import { cloudService, type BackupMeta, type CloudBackup } from '../services/cloud';
import { prepareCloudPayload, readCloudBackupWithKey, type CloudBackupResult } from './cloudBackup';

export type CloudKeyRotationResult =
    'rotated' | 'empty' | 'missing-old-key' | 'missing-new-key' | 'unreadable' | 'conflict' | 'unchanged';

export interface CloudKeyRotationDeps {
    listMeta(token: string): Promise<BackupMeta[]>;
    loadOne(token: string, backupId: string): Promise<CloudBackup>;
    readWithKey(rawData: unknown, key: string): Promise<CloudBackupResult>;
    encrypt(data: unknown): Promise<unknown>;
    save(token: string, data: unknown, expectedBase?: string): Promise<string | null>;
}

const defaults: CloudKeyRotationDeps = {
    listMeta: token => cloudService.listMeta(token),
    loadOne: (token, backupId) => cloudService.loadOne(token, backupId),
    readWithKey: (rawData, key) => readCloudBackupWithKey(rawData, key),
    encrypt: data => prepareCloudPayload(data),
    save: (token, data, expectedBase) => cloudService.save(token, data, expectedBase),
};

/**
 * Re-encrypt the newest cloud revision with the key now cached on this device.
 * The old revision is kept; the new one is a normal conditional insert, so a
 * concurrent device forces a re-read instead of a blind overwrite.
 */
export async function rotateCloudBackupKey(
    token: string,
    oldKey: string | null,
    overrides: Partial<CloudKeyRotationDeps> = {},
): Promise<CloudKeyRotationResult> {
    const deps = { ...defaults, ...overrides };

    if (!oldKey) {
        const metas = await deps.listMeta(token);
        return metas.length === 0 ? 'empty' : 'missing-old-key';
    }

    for (let attempt = 0; attempt < 2; attempt++) {
        const metas = await deps.listMeta(token);
        if (metas.length === 0) return 'empty';
        const newest = [...metas].sort((a, b) => b.created_at - a.created_at || b.id.localeCompare(a.id))[0];
        const backup = await deps.loadOne(token, newest.id);
        const read = await deps.readWithKey(backup.data, oldKey);
        if (read.status !== 'ok') return 'unreadable';
        const encrypted = await deps.encrypt(read.data);
        const saved = await deps.save(token, encrypted, newest.id);
        if (saved) return 'rotated';
    }

    return 'conflict';
}
