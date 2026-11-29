import { describe, expect, it } from 'vitest';
import {
    LEGACY_RECOVERY_KEY,
    LEGACY_ROLE_IMAGE_FOLDER,
    LEGACY_ROLE_RECEIPT_FIELD,
    LEGACY_ROLE_RESULT_INTERCEPTOR,
    LEGACY_SETTINGS_KEY,
    RECOVERY_KEY,
    ROLE_IMAGE_FOLDER,
    ROLE_RECEIPT_FIELD,
    ROLE_RESULT_INTERCEPTOR,
    SETTINGS_KEY,
    getRoleReceipt,
    getRoleReceiptAt,
    migrateRecoveryStorage,
    planRoleImageMigration,
    receiptMatchesTask,
    resolveExtensionSettings,
    rewriteRoleImageLibrary,
    settingsRecordHasContent,
    writeRoleReceipt,
    writeRoleReceiptOn,
} from '../../src/core/identity.js';
import { createRoleBatchRecoveryStore } from '../../src/novel/recoveryStore.js';

function memoryStorage(initial = {}) {
    const values = new Map(Object.entries(initial));
    return {
        values,
        get length() {
            return values.size;
        },
        key(index) {
            return [...values.keys()][index] ?? null;
        },
        getItem(key) {
            return values.has(key) ? values.get(key) : null;
        },
        setItem(key, value) {
            values.set(key, value);
        },
    };
}

describe('identity split: settings key', () => {
    it('copies legacy settings into the new key without mutating or deleting the old record', () => {
        const archive = ['SEED-已完成-查理'];
        const library = {
            workName: 'SEED-作品',
            items: [{ path: `user/images/${LEGACY_ROLE_IMAGE_FOLDER}/nag-marker.png` }],
        };
        const legacy = {
            generationMode: 'novel',
            roleNames: 'SEED-爱丽丝\nSEED-鲍勃',
            roleArchive: archive,
            roleImageLibrary: library,
            prompt: 'NAG-SEED-续写提示',
            isolateRoleResult: true,
        };
        const store = { [LEGACY_SETTINGS_KEY]: legacy };
        const resolved = resolveExtensionSettings(store);
        expect(resolved).toMatchObject({ migrated: true, source: 'legacy' });
        expect(resolved.settings.roleNames).toBe('SEED-爱丽丝\nSEED-鲍勃');
        expect(resolved.settings.roleArchive).toEqual(['SEED-已完成-查理']);
        expect(resolved.settings).not.toBe(legacy);
        expect(resolved.settings.roleArchive).not.toBe(archive);
        expect(resolved.settings.roleImageLibrary).not.toBe(library);
        resolved.settings.roleNames = 'BATCH-戴维';
        resolved.settings.roleArchive.push('BATCH-弗兰克');
        expect(legacy.roleNames).toBe('SEED-爱丽丝\nSEED-鲍勃');
        expect(legacy.roleArchive).toEqual(['SEED-已完成-查理']);
        expect(store[LEGACY_SETTINGS_KEY]).toBe(legacy);
        expect(store[SETTINGS_KEY]).toBeUndefined();
    });

    it('uses the new key when it already has content and leaves the legacy key untouched', () => {
        const store = {
            [LEGACY_SETTINGS_KEY]: { roleNames: '旧名单', roleArchive: ['旧名录'] },
            [SETTINGS_KEY]: { roleNames: '新名单', roleArchive: ['新名录'] },
        };
        const resolved = resolveExtensionSettings(store);
        expect(resolved).toMatchObject({ migrated: false, source: 'current' });
        expect(resolved.settings).toBe(store[SETTINGS_KEY]);
        expect(resolved.settings.roleNames).toBe('新名单');
        expect(store[LEGACY_SETTINGS_KEY]).toEqual({ roleNames: '旧名单', roleArchive: ['旧名录'] });
    });

    it('treats an empty new-key object as missing and migrates from legacy', () => {
        const store = { [SETTINGS_KEY]: {}, [LEGACY_SETTINGS_KEY]: { roleNames: '旧名单' } };
        const resolved = resolveExtensionSettings(store);
        expect(resolved.migrated).toBe(true);
        expect(resolved.settings.roleNames).toBe('旧名单');
        expect(store[SETTINGS_KEY]).toEqual({});
    });

    it('does not consider an empty record as content', () => {
        expect(settingsRecordHasContent(null)).toBe(false);
        expect(settingsRecordHasContent({})).toBe(false);
        expect(settingsRecordHasContent({ roleNames: '' })).toBe(true);
    });
});

describe('identity split: interceptors do not collide', () => {
    it('uses a distinct interceptor name so SillyTavern calls each plugin once', async () => {
        expect(ROLE_RESULT_INTERCEPTOR).toBe('RoleBatch_isolateRoleResult');
        expect(LEGACY_ROLE_RESULT_INTERCEPTOR).toBe('NovelGen_isolateRoleResult');
        expect(ROLE_RESULT_INTERCEPTOR).not.toBe(LEGACY_ROLE_RESULT_INTERCEPTOR);
        const calls = [];
        const globalThisLike = {
            [LEGACY_ROLE_RESULT_INTERCEPTOR]: () => calls.push('nag'),
            [ROLE_RESULT_INTERCEPTOR]: () => calls.push('batch'),
        };
        const sortManifestsByOrder = (a, b) =>
            parseInt(a.loading_order) - parseInt(b.loading_order) ||
            String(a.display_name).localeCompare(String(b.display_name));
        const manifests = {
            'third-party/Novel-Auto-Generator': {
                display_name: '小说自动生成器',
                loading_order: 9999,
                generate_interceptor: LEGACY_ROLE_RESULT_INTERCEPTOR,
            },
            'third-party/st-role-card-batch': {
                display_name: '角色卡批量生成器',
                loading_order: 9999,
                generate_interceptor: ROLE_RESULT_INTERCEPTOR,
            },
        };
        for (const manifest of Object.values(manifests)
            .filter((item) => item.generate_interceptor)
            .sort(sortManifestsByOrder)) {
            await globalThisLike[manifest.generate_interceptor]();
        }
        expect(calls.sort()).toEqual(['batch', 'nag']);
        expect(calls).toHaveLength(2);
    });
});

describe('identity split: settings isolation when both plugins save', () => {
    it('no longer overwrites the novel generator key when the batch plugin saves', () => {
        const extensionSettings = {
            [LEGACY_SETTINGS_KEY]: { roleNames: 'NAG-爱丽丝', generationMode: 'novel', prompt: 'NAG提示' },
        };
        const resolved = resolveExtensionSettings(extensionSettings);
        const batchSettings = { ...resolved.settings, roleNames: 'BATCH-戴维', generationMode: 'role-batch' };
        extensionSettings[SETTINGS_KEY] ??= {};
        Object.assign(extensionSettings[SETTINGS_KEY], batchSettings);
        expect(extensionSettings[LEGACY_SETTINGS_KEY]).toEqual({
            roleNames: 'NAG-爱丽丝',
            generationMode: 'novel',
            prompt: 'NAG提示',
        });
        expect(extensionSettings[SETTINGS_KEY].roleNames).toBe('BATCH-戴维');
        expect(extensionSettings[SETTINGS_KEY].generationMode).toBe('role-batch');
    });
});

describe('identity split: recovery storage', () => {
    it('copies the legacy journal and chat keys, and leaves the old keys in place', () => {
        const legacy = JSON.stringify({
            schemaVersion: 1,
            updatedAt: 1,
            id: 'b',
            identity: 'c1',
            template: '[[角色名]]',
            names: ['甲'],
            items: [],
            promptFloor: 0,
        });
        const chat = JSON.stringify({
            schemaVersion: 1,
            updatedAt: 2,
            id: 'b2',
            identity: 'c2',
            template: '[[角色名]]',
            names: ['乙'],
            items: [],
            promptFloor: 1,
        });
        const storage = memoryStorage({
            [LEGACY_RECOVERY_KEY]: legacy,
            [`${LEGACY_RECOVERY_KEY}:chat:c2`]: chat,
        });
        const result = migrateRecoveryStorage(storage);
        expect(result.copied.map((item) => item.to).sort()).toEqual([RECOVERY_KEY, `${RECOVERY_KEY}:chat:c2`].sort());
        expect(storage.getItem(LEGACY_RECOVERY_KEY)).toBe(legacy);
        expect(storage.getItem(`${LEGACY_RECOVERY_KEY}:chat:c2`)).toBe(chat);
        expect(storage.getItem(RECOVERY_KEY)).toBe(legacy);
        expect(storage.getItem(`${RECOVERY_KEY}:chat:c2`)).toBe(chat);
    });

    it('does not overwrite an existing new-key journal', () => {
        const storage = memoryStorage({
            [LEGACY_RECOVERY_KEY]: '{"schemaVersion":1,"updatedAt":1}',
            [RECOVERY_KEY]: '{"schemaVersion":1,"updatedAt":9,"kept":true}',
        });
        const result = migrateRecoveryStorage(storage);
        expect(result.copied).toEqual([]);
        expect(storage.getItem(RECOVERY_KEY)).toBe('{"schemaVersion":1,"updatedAt":9,"kept":true}');
        expect(storage.getItem(LEGACY_RECOVERY_KEY)).toBe('{"schemaVersion":1,"updatedAt":1}');
    });

    it('migrates automatically when a recovery store is created', () => {
        const payload = JSON.stringify({
            schemaVersion: 1,
            updatedAt: 1,
            id: 'b',
            identity: 'chat-1',
            template: '[[角色名]]',
            names: ['甲'],
            items: [],
            promptFloor: 0,
        });
        const storage = memoryStorage({ [LEGACY_RECOVERY_KEY]: payload });
        const store = createRoleBatchRecoveryStore(() => storage);
        expect(storage.getItem(RECOVERY_KEY)).toBe(payload);
        expect(storage.getItem(LEGACY_RECOVERY_KEY)).toBe(payload);
        expect(store.read().id).toBe('b');
    });
});

describe('identity split: image library migration', () => {
    const oldPath = `user/images/${LEGACY_ROLE_IMAGE_FOLDER}/nag-marker.png`;
    const library = { workName: 'SEED-作品', items: [{ name: 'SEED-爱丽丝', path: oldPath, thumbPath: oldPath }] };

    it('plans a copy when the new folder is empty and the library still points at the old folder', () => {
        const plan = planRoleImageMigration({ library, oldFiles: ['nag-marker.png'], newFiles: [] });
        expect(plan).toMatchObject({ action: 'copy-and-rewrite', filesToCopy: ['nag-marker.png'], rewriteIndex: true });
        const rewritten = rewriteRoleImageLibrary(library, LEGACY_ROLE_IMAGE_FOLDER, ROLE_IMAGE_FOLDER);
        expect(rewritten.items[0].path).toBe(`user/images/${ROLE_IMAGE_FOLDER}/nag-marker.png`);
        expect(library.items[0].path).toBe(oldPath);
    });

    it('skips rewriting when the library already uses the new folder', () => {
        const current = rewriteRoleImageLibrary(library, LEGACY_ROLE_IMAGE_FOLDER, ROLE_IMAGE_FOLDER);
        const plan = planRoleImageMigration({
            library: current,
            oldFiles: ['nag-marker.png'],
            newFiles: ['nag-marker.png'],
        });
        expect(plan.action).toBe('none');
    });

    it('keeps the original index when a copy fails (readonly fallback)', async () => {
        const onNotice = [];
        const result = await simulateHostMigration(library, {
            oldFiles: ['nag-marker.png'],
            newFiles: [],
            copy: async () => {
                throw new Error('复制失败');
            },
            onNotice: (message) => onNotice.push(message),
        });
        expect(result.migrated).toBe(false);
        expect(result.fallback).toBe('readonly-legacy');
        expect(result.library).toBe(library);
        expect(result.library.items[0].path).toBe(oldPath);
        expect(onNotice[0]).toContain('复制失败');
    });
});

describe('identity split: receipts', () => {
    it('reads legacy receipts and writes only the new field', () => {
        const extra = { [LEGACY_ROLE_RECEIPT_FIELD]: { taskId: 't1', itemId: 'a', status: 'complete' } };
        expect(getRoleReceipt(extra)).toEqual({ taskId: 't1', itemId: 'a', status: 'complete' });
        writeRoleReceipt(extra, { taskId: 't1', itemId: 'a', status: 'invalid' });
        expect(extra[ROLE_RECEIPT_FIELD]).toEqual({ taskId: 't1', itemId: 'a', status: 'invalid' });
        expect(extra[LEGACY_ROLE_RECEIPT_FIELD]).toBeUndefined();
    });

    it('does not claim a receipt from another task', () => {
        const receipt = { taskId: 'other', itemId: 'a', status: 'complete' };
        expect(receiptMatchesTask(receipt, 'mine')).toBe(false);
        expect(receiptMatchesTask(receipt, 'other')).toBe(true);
    });

    it('reads only the swipe receipt, not the message-level extra', () => {
        const message = {
            extra: { [ROLE_RECEIPT_FIELD]: { taskId: 't', itemId: 'a', status: 'complete' } },
            swipe_info: [{ extra: { [ROLE_RECEIPT_FIELD]: { taskId: 't', itemId: 'a', status: 'complete' } } }, {}],
        };
        expect(getRoleReceiptAt(message, 0).itemId).toBe('a');
        expect(getRoleReceiptAt(message, 1)).toBeUndefined();
        expect(getRoleReceiptAt(message, 0) ?? getRoleReceipt(message.extra)).toEqual({
            taskId: 't',
            itemId: 'a',
            status: 'complete',
        });
    });

    it('writes the new field onto a message without creating the legacy field', () => {
        const message = {};
        writeRoleReceiptOn(message, { taskId: 't', itemId: 'i', status: 'complete' });
        expect(message.extra[ROLE_RECEIPT_FIELD].taskId).toBe('t');
        expect(message.extra[LEGACY_ROLE_RECEIPT_FIELD]).toBeUndefined();
    });
});

/** Mirrors the host fallback contract used by migrateRoleImageLibrary. */
async function simulateHostMigration(library, { oldFiles, newFiles, copy, onNotice }) {
    const plan = planRoleImageMigration({ library, oldFiles, newFiles });
    if (plan.action === 'none') return { library, migrated: false };
    try {
        for (const fileName of plan.filesToCopy) await copy(fileName);
        return {
            library: rewriteRoleImageLibrary(library, LEGACY_ROLE_IMAGE_FOLDER, ROLE_IMAGE_FOLDER),
            migrated: true,
        };
    } catch (error) {
        onNotice?.(error?.message || String(error));
        return { library, migrated: false, fallback: 'readonly-legacy', error };
    }
}
