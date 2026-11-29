import { describe, expect, it } from 'vitest';
import {
    addNamesToRoster,
    getRoleImageForRequest,
    importRoleImageZip,
    listChecklistRoles,
    matchRoleImage,
    setRoleImageDisabled,
} from '../../src/novel/roleImageLibrary.js';
import { parseRoleImageName } from '../../src/novel/roleName.js';

function library(items, workNames, checklist) {
    return {
        workName: workNames[0],
        workNames,
        items: items.map((item, index) => ({
            path: `/user/images/st-role-card-batch-role-images/${index}.png`,
            aliases: [],
            fileName: item.name,
            ...item,
        })),
        noImageNames: [],
        checklist: checklist || { roles: items.map((item) => item.name), skins: [] },
    };
}

const matchName = (name, lib) => matchRoleImage(name, lib).item?.name ?? null;

describe('release-ZIP acceptance fixtures (synthetic, no online assets)', () => {
    const azur = library(
        [
            { name: '拉菲' },
            { name: '拉菲II' },
            { name: '独角兽' },
            { name: 'Z23' },
            { name: '关岛' },
            { name: '胜利' },
            { name: '长门' },
            { name: '长门（META）', aliases: ['长门·META'] },
            { name: '克利夫兰' },
            { name: '克利夫兰（μ兵装）' },
            { name: '克利夫兰（META）', aliases: ['克利夫兰·META'] },
            { name: '绊爱' },
            { name: '绊爱（Anniversary）', aliases: ['绊爱·Anniversary'] },
            { name: '绊爱（Elegant）', aliases: ['绊爱·Elegant'] },
            { name: '绊爱（SuperGamer）', aliases: ['绊爱·SuperGamer'] },
            { name: '天城' },
            { name: '天城CV' },
        ],
        ['碧蓝航线', '碧蓝', 'Azur Lane'],
    );

    const waves = library(
        [
            { name: '今汐' },
            { name: '散华' },
            { name: '珂莱塔' },
            { name: '长离' },
            { name: '秧秧' },
            { name: '秧秧（玄翎）', aliases: ['玄翎'] },
            { name: '今汐（桃夭灼灼）' },
            { name: '散华（叱妖诰）' },
        ],
        ['鸣潮', 'Wuthering Waves'],
        {
            roles: ['今汐', '散华', '珂莱塔', '长离', '秧秧', '秧秧（玄翎）'],
            skins: ['今汐（桃夭灼灼）', '散华（叱妖诰）'],
        },
    );

    const archive = library(
        [
            { name: '砂狼白子' },
            { name: '砂狼白子（泳装）' },
            { name: '砂狼白子（骑行）' },
            { name: '春原瞬' },
            { name: '春原瞬（幼女）' },
            { name: '春原瞬（泳装·幼女）' },
            { name: '白洲梓' },
            { name: '白洲梓（赛车）' },
        ],
        ['蔚蓝档案', '碧蓝档案', 'Blue Archive', 'BA'],
        {
            roles: ['砂狼白子', '春原瞬', '白洲梓'],
            skins: ['砂狼白子（泳装）', '砂狼白子（骑行）', '春原瞬（幼女）', '春原瞬（泳装·幼女）', '白洲梓（赛车）'],
        },
    );

    it('matches a retrofit character by the base name only, and does not invent a （改造） form', () => {
        expect(matchName('拉菲', azur)).toBe('拉菲');
        expect(matchName('碧蓝航线拉菲', azur)).toBe('拉菲');
        expect(matchName('独角兽', azur)).toBe('独角兽');
        expect(matchName('Z23', azur)).toBe('Z23');
        expect(matchRoleImage('拉菲（改造）', azur).item).toBeNull();
        expect(matchRoleImage('拉菲（改造）', azur).reason).toContain('不使用本体图');
        expect(matchName('拉菲II', azur)).toBe('拉菲II');
    });

    it('keeps English event forms distinct from the base, including work-prefixed roster names', () => {
        expect(parseRoleImageName('绊爱（Anniversary）', azur.workNames)).toEqual({
            role: '绊爱',
            notes: ['anniversary'],
            key: '绊爱anniversary',
            work: '',
        });
        expect(matchName('绊爱', azur)).toBe('绊爱');
        expect(matchName('碧蓝航线绊爱', azur)).toBe('绊爱');
        expect(matchName('碧蓝绊爱', azur)).toBe('绊爱');
        expect(matchName('Azur Lane绊爱', azur)).toBe('绊爱');
        for (const form of ['绊爱（Anniversary）', '绊爱（Elegant）', '绊爱（SuperGamer）']) {
            expect(matchName(form, azur), form).toBe(form);
            expect(matchName(`碧蓝航线${form}`, azur), `碧蓝航线${form}`).toBe(form);
            expect(matchName(`碧蓝${form}`, azur), `碧蓝${form}`).toBe(form);
        }
        expect(matchName('绊爱·Anniversary', azur)).toBe('绊爱（Anniversary）');
    });

    it('still treats a parenthesized original name as a gloss of the base image', () => {
        expect(matchName('关岛（Guam）', azur)).toBe('关岛');
        expect(matchName('胜利（Victory）', azur)).toBe('胜利');
        expect(matchName('碧蓝航线关岛（Guam）', azur)).toBe('关岛');
        const glossFile = library([{ name: '胜利（Victory）' }], ['碧蓝航线', '碧蓝', 'Azur Lane']);
        expect(matchName('胜利', glossFile)).toBe('胜利（Victory）');
        expect(matchName('胜利（Victory）', glossFile)).toBe('胜利（Victory）');
    });

    it('matches META, muse forms, aliases and does no contains-matching', () => {
        expect(matchName('长门', azur)).toBe('长门');
        expect(matchName('长门（META）', azur)).toBe('长门（META）');
        expect(matchName('长门·META', azur)).toBe('长门（META）');
        expect(matchName('克利夫兰（μ兵装）', azur)).toBe('克利夫兰（μ兵装）');
        expect(matchName('天城', azur)).toBe('天城');
        expect(matchName('天城CV', azur)).toBe('天城CV');
        expect(matchName('拉', azur)).toBeNull();
        expect(matchName('没有这艘船', azur)).toBeNull();
    });

    it('never sends a skin when the roster only names the base, and requires the skin name to pick one', () => {
        expect(matchName('今汐', waves)).toBe('今汐');
        expect(matchName('鸣潮今汐', waves)).toBe('今汐');
        expect(matchName('Wuthering Waves今汐', waves)).toBe('今汐');
        expect(matchName('今汐（桃夭灼灼）', waves)).toBe('今汐（桃夭灼灼）');
        expect(matchName('散华（叱妖诰）', waves)).toBe('散华（叱妖诰）');
        expect(matchName('今汐（不存在皮肤）', waves)).toBeNull();
        expect(matchName('秧秧', waves)).toBe('秧秧');
        expect(matchName('秧秧（玄翎）', waves)).toBe('秧秧（玄翎）');
        expect(matchName('玄翎', waves)).toBe('秧秧（玄翎）');
    });

    it('uses Blue Archive work aliases, keeps short names from matching longer ones, and honors skins', () => {
        expect(matchName('砂狼白子', archive)).toBe('砂狼白子');
        expect(matchName('白子', archive)).toBeNull();
        expect(matchName('蔚蓝档案砂狼白子', archive)).toBe('砂狼白子');
        expect(matchName('碧蓝档案砂狼白子', archive)).toBe('砂狼白子');
        expect(matchName('BA砂狼白子', archive)).toBe('砂狼白子');
        expect(matchName('砂狼白子（泳装）', archive)).toBe('砂狼白子（泳装）');
        expect(matchName('春原瞬（泳装·幼女）', archive)).toBe('春原瞬（泳装·幼女）');
        expect(matchName('白洲梓（赛车）', archive)).toBe('白洲梓（赛车）');
    });

    it('still generates text when the image is missing, ambiguous, or manually disabled', () => {
        const twins = library(
            [
                { name: '特工甲', aliases: ['特工'] },
                { name: '特工乙', aliases: ['特工'] },
            ],
            ['示例'],
        );
        const ambiguous = matchRoleImage('特工', twins);
        expect(ambiguous.status).toBe('ambiguous');
        expect(getRoleImageForRequest('特工', twins)).toBeNull();
        expect(getRoleImageForRequest('没有这个角色', azur)).toBeNull();
        const disabled = setRoleImageDisabled('拉菲', true, azur);
        expect(getRoleImageForRequest('拉菲', disabled)).toBeNull();
        expect(getRoleImageForRequest('碧蓝航线拉菲', disabled)).toBeNull();
        expect(getRoleImageForRequest('独角兽', disabled)?.name).toBe('独角兽');
    });

    it('lists checklist roles without skins, and can append them to a roster', () => {
        const rows = listChecklistRoles(waves, '今汐\n');
        expect(rows.roles.map((row) => row.name)).toEqual(['今汐', '散华', '珂莱塔', '长离', '秧秧', '秧秧（玄翎）']);
        expect(rows.skins.map((row) => row.name)).toEqual(['今汐（桃夭灼灼）', '散华（叱妖诰）']);
        expect(rows.roles.find((row) => row.name === '今汐').inRoster).toBe(true);
        expect(addNamesToRoster('今汐\n', ['散华', '今汐'])).toEqual({
            text: '今汐\n散华',
            added: ['散华'],
            skipped: 1,
        });
    });
});

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);

function crc32(bytes) {
    let crc = -1;
    for (const byte of bytes) {
        crc ^= byte;
        for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
    return (crc ^ -1) >>> 0;
}

function makeZip(entries) {
    const locals = [];
    const centrals = [];
    let offset = 0;
    for (const entry of entries) {
        const data = typeof entry.data === 'string' ? new TextEncoder().encode(entry.data) : entry.data;
        const nameBytes = new TextEncoder().encode(entry.name);
        const flags = 0x0800;
        const crc = crc32(data);
        const local = new Uint8Array(30 + nameBytes.length);
        const lv = new DataView(local.buffer);
        lv.setUint32(0, 0x04034b50, true);
        lv.setUint16(4, 20, true);
        lv.setUint16(6, flags, true);
        lv.setUint32(14, crc, true);
        lv.setUint32(18, data.length, true);
        lv.setUint32(22, data.length, true);
        lv.setUint16(26, nameBytes.length, true);
        local.set(nameBytes, 30);
        const central = new Uint8Array(46 + nameBytes.length);
        const cv = new DataView(central.buffer);
        cv.setUint32(0, 0x02014b50, true);
        cv.setUint16(4, 20, true);
        cv.setUint16(6, 20, true);
        cv.setUint16(8, flags, true);
        cv.setUint32(16, crc, true);
        cv.setUint32(20, data.length, true);
        cv.setUint32(24, data.length, true);
        cv.setUint16(28, nameBytes.length, true);
        cv.setUint32(42, offset, true);
        central.set(nameBytes, 46);
        locals.push(local, data);
        centrals.push(central);
        offset += local.length + data.length;
    }
    const centralSize = centrals.reduce((total, part) => total + part.length, 0);
    const end = new Uint8Array(22);
    const ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    return [...locals, ...centrals, end];
}

function createHost() {
    const uploads = [];
    return {
        uploads,
        uploadRoleImage: async (blob, id, extension) => {
            const path = `/user/images/st-role-card-batch-role-images/${id}.${extension}`;
            uploads.push(path);
            return path;
        },
        deleteRoleImage: async () => {},
    };
}

describe('legacy and mixed ZIP layouts (synthetic)', () => {
    const fakeThumbnail = async () => ({
        ok: true,
        thumbnail: new Blob([new Uint8Array([1, 2, 3])], { type: 'image/webp' }),
    });

    it('imports a legacy 00-清单.md at the archive root', async () => {
        const manifest = `# 示例角色图片清单\n\n- [x] [安比](<安比.png>)\n\n## 皮肤\n\n- [x] [安比（泳装）](<安比（泳装）.png>)\n`;
        const result = await importRoleImageZip(
            new File(
                makeZip([
                    { name: '00-清单.md', data: manifest },
                    { name: '安比.png', data: PNG },
                    { name: '安比（泳装）.png', data: PNG },
                ]),
                'legacy-root.zip',
            ),
            createHost(),
            { makeThumbnail: fakeThumbnail },
        );
        expect(result.library.checklist).toEqual({ roles: ['安比'], skins: ['安比（泳装）'] });
        expect(matchName('安比', result.library)).toBe('安比');
        expect(matchName('安比（泳装）', result.library)).toBe('安比（泳装）');
        expect(matchName('安比', result.library)).toBe('安比');
    });

    it('imports the new role/skin pair under a work folder', async () => {
        const result = await importRoleImageZip(
            new File(
                makeZip([
                    {
                        name: '鸣潮/00-角色清单.md',
                        data: '# 鸣潮角色图片清单\n\n作品别名：鸣潮、Wuthering Waves\n\n- [x] [今汐](<今汐.png>)\n',
                    },
                    {
                        name: '鸣潮/01-皮肤清单.md',
                        data: '# 鸣潮皮肤图片清单\n\n## 今汐\n\n- [x] [今汐（桃夭灼灼）](<今汐（桃夭灼灼）.png>)\n',
                    },
                    { name: '鸣潮/今汐.png', data: PNG },
                    { name: '鸣潮/今汐（桃夭灼灼）.png', data: PNG },
                ]),
                'wuthering-waves.zip',
            ),
            createHost(),
            { makeThumbnail: fakeThumbnail },
        );
        expect(result.library.workNames).toEqual(expect.arrayContaining(['鸣潮', 'Wuthering Waves']));
        expect(matchName('今汐', result.library)).toBe('今汐');
        expect(matchName('今汐（桃夭灼灼）', result.library)).toBe('今汐（桃夭灼灼）');
        expect(matchName('Wuthering Waves今汐', result.library)).toBe('今汐');
    });
});
