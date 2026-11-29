#!/usr/bin/env node
/**
 * 对真实发布包的清单做配图验收（不写进常规 CI）。
 *
 * 用法：
 *   node scripts/accept-real-image-zips.mjs --manifests /path/to/extracted-md
 *   ACCEPT_IMAGE_MANIFEST_DIR=/path/to/extracted-md node scripts/accept-real-image-zips.mjs
 *
 * 目录里应有「作品名/00-角色清单.md」，以及可选的「01-皮肤清单.md」。
 * 找不到目录时退出码 0，并打印跳过说明，以免误加入 CI 后缺包失败。
 */
import fs from 'node:fs';
import path from 'node:path';
import { matchRoleImage, parseChecklistRoles, parseChecklistWorkNames } from '../src/novel/roleImageLibrary.js';

function argValue(flag, fallback) {
    const index = process.argv.indexOf(flag);
    if (index >= 0 && process.argv[index + 1]) return process.argv[index + 1];
    return fallback;
}

const manifestRoot = argValue('--manifests', '') || process.env.ACCEPT_IMAGE_MANIFEST_DIR || '';

if (!manifestRoot || !fs.existsSync(manifestRoot)) {
    console.log('跳过真实发布包验收：未提供清单目录。传入 --manifests <dir> 或设置 ACCEPT_IMAGE_MANIFEST_DIR。');
    process.exit(0);
}

function loadWork(work) {
    const dir = path.join(manifestRoot, work);
    const roleFile = path.join(dir, '00-角色清单.md');
    if (!fs.existsSync(roleFile)) return null;
    const skinFile = path.join(dir, '01-皮肤清单.md');
    const roleText = fs.readFileSync(roleFile, 'utf8');
    const skinText = fs.existsSync(skinFile) ? fs.readFileSync(skinFile, 'utf8') : '';
    const items = [];
    const push = (text) => {
        for (const line of text.split(/\r?\n/)) {
            const matched = line.match(/^\s*-\s*\[[ xX]\]\s*\[([^\]]+)\]\((<[^>]+>|[^)]*)\)(.*)$/);
            if (!matched) continue;
            const target = decodeURIComponent(matched[2].replace(/^<|>$/g, '').trim());
            const alias = matched[3].match(/(?:^|\s)别名[:：]\s*([^;；]*?)(?:\s+备注[:：].*)?\s*$/)?.[1] || '';
            items.push({
                name: matched[1].trim(),
                aliases: alias
                    .split(/[、,，/／]/)
                    .map((value) => value.trim())
                    .filter(Boolean),
                fileName: path.basename(target).replace(/\.[^.]+$/, ''),
                path: `${work}/${target}`,
            });
        }
    };
    push(roleText);
    push(skinText);
    const roleParsed = parseChecklistRoles(roleText);
    const skinParsed = parseChecklistRoles(skinText);
    const roleNames = new Set(roleParsed.roles);
    return {
        workName: work,
        workNames: parseChecklistWorkNames(roleText, work),
        items,
        noImageNames: [],
        checklist: {
            roles: roleParsed.roles,
            skins: [...skinParsed.roles, ...skinParsed.skins].filter((name) => !roleNames.has(name)),
        },
    };
}

function expectMatch(lib, input, expected) {
    const result = matchRoleImage(input, lib);
    const got = result.item?.name ?? null;
    return {
        ok: got === expected,
        input,
        expected,
        got,
        status: result.status,
        reason: result.reason || '',
    };
}

const cases = [
    ['鸣潮', '今汐', '今汐'],
    ['鸣潮', '今汐（桃夭灼灼）', '今汐（桃夭灼灼）'],
    ['鸣潮', '鸣潮今汐', '今汐'],
    ['鸣潮', 'Wuthering Waves今汐', '今汐'],
    ['鸣潮', '散华（叱妖诰）', '散华（叱妖诰）'],
    ['鸣潮', '秧秧', '秧秧'],
    ['鸣潮', '秧秧（玄翎）', '秧秧（玄翎）'],
    ['鸣潮', '玄翎', '秧秧（玄翎）'],
    ['鸣潮', '不存在的角色', null],
    ['鸣潮', '今汐（不存在皮肤）', null],
    ['蔚蓝档案', '砂狼白子', '砂狼白子'],
    ['蔚蓝档案', '白子', null],
    ['蔚蓝档案', '砂狼白子（泳装）', '砂狼白子（泳装）'],
    ['蔚蓝档案', '蔚蓝档案砂狼白子', '砂狼白子'],
    ['蔚蓝档案', 'BA砂狼白子', '砂狼白子'],
    ['蔚蓝档案', '春原瞬（泳装·幼女）', '春原瞬（泳装·幼女）'],
    ['蔚蓝档案', '白洲梓（赛车）', '白洲梓（赛车）'],
    ['蔚蓝档案', '清澄晶', null],
    ['蔚蓝档案', '剑先鹤城（体操服）', null],
    ['碧蓝航线', '拉菲', '拉菲'],
    ['碧蓝航线', '拉菲（改造）', null],
    ['碧蓝航线', '碧蓝航线拉菲', '拉菲'],
    ['碧蓝航线', '碧蓝拉菲', '拉菲'],
    ['碧蓝航线', 'Azur Lane拉菲', '拉菲'],
    ['碧蓝航线', '拉菲II', '拉菲II'],
    ['碧蓝航线', '独角兽', '独角兽'],
    ['碧蓝航线', '独角兽（改造）', null],
    ['碧蓝航线', 'Z23', 'Z23'],
    ['碧蓝航线', 'Z23（改造）', null],
    ['碧蓝航线', '长门', '长门'],
    ['碧蓝航线', '长门（META）', '长门（META）'],
    ['碧蓝航线', '长门·META', '长门（META）'],
    ['碧蓝航线', '克利夫兰（μ兵装）', '克利夫兰（μ兵装）'],
    ['碧蓝航线', '绊爱', '绊爱'],
    ['碧蓝航线', '绊爱（Anniversary）', '绊爱（Anniversary）'],
    ['碧蓝航线', '绊爱·Anniversary', '绊爱（Anniversary）'],
    ['碧蓝航线', '碧蓝航线绊爱', '绊爱'],
    ['碧蓝航线', '碧蓝绊爱', '绊爱'],
    ['碧蓝航线', '碧蓝航线绊爱（Anniversary）', '绊爱（Anniversary）'],
    ['碧蓝航线', '绊爱（Elegant）', '绊爱（Elegant）'],
    ['碧蓝航线', '绊爱（SuperGamer）', '绊爱（SuperGamer）'],
    ['碧蓝航线', '关岛（Guam）', '关岛'],
    ['碧蓝航线', '胜利（Victory）', '胜利'],
    ['碧蓝航线', '天城', '天城'],
    ['碧蓝航线', '天城CV', '天城CV'],
    ['碧蓝航线', '没有这艘船', null],
    ['碧蓝航线', '恶毒（μ兵装）', null],
    ['碧蓝航线', '22', null],
    ['碧蓝航线', '久远', null],
];

const works = ['鸣潮', '蔚蓝档案', '碧蓝航线'];
const failures = [];
let ran = 0;
for (const work of works) {
    const lib = loadWork(work);
    if (!lib) {
        console.log(`跳过 ${work}：清单不在 ${manifestRoot}`);
        continue;
    }
    console.log(
        `${work}：${lib.items.length} 张图，角色 ${lib.checklist.roles.length}，皮肤 ${lib.checklist.skins.length}`,
    );
    for (const [, input, expected] of cases.filter((item) => item[0] === work)) {
        ran += 1;
        const result = expectMatch(lib, input, expected);
        if (!result.ok) failures.push({ work, ...result });
    }
    if (work === '碧蓝航线') {
        for (const item of lib.items.filter((entry) => entry.name.includes('（'))) {
            for (const query of [item.name, `碧蓝航线${item.name}`, `碧蓝${item.name}`, `Azur Lane${item.name}`]) {
                ran += 1;
                const result = expectMatch(lib, query, item.name);
                if (!result.ok) failures.push({ work, ...result });
            }
        }
        const groups = new Map();
        for (const item of lib.items) {
            const base = item.name.replace(/（.+）$/, '');
            if (!groups.has(base)) groups.set(base, []);
            groups.get(base).push(item.name);
        }
        for (const [base, names] of groups) {
            if (names.length < 2 || !names.includes(base)) continue;
            for (const query of [base, `碧蓝航线${base}`, `碧蓝${base}`]) {
                ran += 1;
                const result = expectMatch(lib, query, base);
                if (!result.ok) failures.push({ work, ...result });
            }
        }
    }
}

for (const failure of failures) {
    console.log(
        `FAIL ${failure.work} ${JSON.stringify(failure.input)} => ${failure.status} ${failure.got} 期望 ${failure.expected} ${failure.reason}`,
    );
}
console.log(`真实包清单验收：${ran - failures.length}/${ran} 通过，失败 ${failures.length}`);
process.exit(failures.length ? 1 : 0);
