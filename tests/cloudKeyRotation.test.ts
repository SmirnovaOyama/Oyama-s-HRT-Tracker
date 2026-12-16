import { describe, expect, it, vi } from 'vitest';
import { deriveCloudKey, encryptCloudPayload } from '../src/domain';
import { readCloudBackupWithKey } from '../src/utils/cloudBackup';
import { rotateCloudBackupKey, type CloudKeyRotationDeps } from '../src/utils/cloudKeyRotation';

const meta = (id: string, createdAt: number) => ({ id, created_at: createdAt, data_size: 10 });
const backup = (id: string, data: string) => ({ id, user_id: 'synthetic-user', data, created_at: 0 });

const deps = (overrides: Partial<CloudKeyRotationDeps> = {}): CloudKeyRotationDeps => ({
    listMeta: vi.fn(async () => [meta('b1', 1)]),
    loadOne: vi.fn(async () => backup('b1', 'old-cipher')),
    readWithKey: vi.fn(async () => ({ status: 'ok' as const, data: { events: [{ id: 'e1' }] } })),
    encrypt: vi.fn(async data => ({ cipher: 'new-key', data })),
    save: vi.fn(async () => 'b2'),
    ...overrides,
});

describe('cloud key rotation', () => {
    it('re-encrypts the newest readable revision against that revision id', async () => {
        const readWithKey = vi.fn(async () => ({ status: 'ok' as const, data: { events: [{ id: 'e1' }] } }));
        const save = vi.fn(async () => 'b2');
        const testDeps = deps({
            listMeta: vi.fn(async () => [meta('old', 1), meta('newest', 2)]),
            loadOne: vi.fn(async () => backup('newest', 'old-cipher')),
            readWithKey,
            save,
        });

        await expect(rotateCloudBackupKey('token', 'old-key', testDeps)).resolves.toBe('rotated');
        expect(testDeps.loadOne).toHaveBeenCalledWith('token', 'newest');
        expect(readWithKey).toHaveBeenCalledWith('old-cipher', 'old-key');
        expect(save).toHaveBeenCalledWith('token', { cipher: 'new-key', data: { events: [{ id: 'e1' }] } }, 'newest');
    });

    it('reports an empty cloud without encrypting anything', async () => {
        const testDeps = deps({ listMeta: vi.fn(async () => []) });
        await expect(rotateCloudBackupKey('token', 'old-key', testDeps)).resolves.toBe('empty');
        expect(testDeps.encrypt).not.toHaveBeenCalled();
        expect(testDeps.save).not.toHaveBeenCalled();
    });

    it('does not claim rotation when this device has no old key', async () => {
        const testDeps = deps();
        await expect(rotateCloudBackupKey('token', null, testDeps)).resolves.toBe('missing-old-key');
        expect(testDeps.listMeta).toHaveBeenCalledWith('token');
        expect(testDeps.encrypt).not.toHaveBeenCalled();
        expect(testDeps.save).not.toHaveBeenCalled();
    });

    it('treats a cloud with no revision as empty even without an old key', async () => {
        const testDeps = deps({ listMeta: vi.fn(async () => []) });
        await expect(rotateCloudBackupKey('token', null, testDeps)).resolves.toBe('empty');
    });

    it('reports unreadable instead of uploading a replacement', async () => {
        const testDeps = deps({
            readWithKey: vi.fn(async () => ({ status: 'locked' as const })),
        });
        await expect(rotateCloudBackupKey('token', 'old-key', testDeps)).resolves.toBe('unreadable');
        expect(testDeps.save).not.toHaveBeenCalled();
    });

    it('retries once when another device writes first', async () => {
        const listMeta = vi
            .fn()
            .mockResolvedValueOnce([meta('b1', 1)])
            .mockResolvedValueOnce([meta('b1', 1), meta('b2', 2)]);
        const save = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce('b3');
        const testDeps = deps({ listMeta, save });

        await expect(rotateCloudBackupKey('token', 'old-key', testDeps)).resolves.toBe('rotated');
        expect(save).toHaveBeenNthCalledWith(1, 'token', expect.anything(), 'b1');
        expect(save).toHaveBeenNthCalledWith(2, 'token', expect.anything(), 'b2');
    });

    it('reports conflict when the retry also loses the race', async () => {
        const testDeps = deps({ save: vi.fn(async () => null) });
        await expect(rotateCloudBackupKey('token', 'old-key', testDeps)).resolves.toBe('conflict');
    });

    it('makes old ciphertext readable only with the old key and new ciphertext with the new key', async () => {
        const oldKey = await deriveCloudKey('old-password', 'synthetic-user');
        const newKey = await deriveCloudKey('new-password', 'synthetic-user');
        const oldCipher = await encryptCloudPayload(JSON.stringify({ events: [{ id: 'e1' }] }), oldKey);

        await expect(readCloudBackupWithKey(oldCipher, oldKey)).resolves.toEqual({
            status: 'ok',
            data: { events: [{ id: 'e1' }] },
        });
        await expect(readCloudBackupWithKey(oldCipher, newKey)).resolves.toEqual({ status: 'locked' });

        const newCipher = await encryptCloudPayload(JSON.stringify({ events: [{ id: 'e2' }] }), newKey);
        await expect(readCloudBackupWithKey(newCipher, newKey)).resolves.toEqual({
            status: 'ok',
            data: { events: [{ id: 'e2' }] },
        });
    });
});
