import { describe, expect, it } from 'vitest';
import {
    decryptCloudPayload,
    decryptData,
    deriveCloudKey,
    encryptCloudPayload,
    encryptData,
    isCloudEncrypted,
} from '../src/domain';
import { readBackupEnvelope, isSupportedExportEnvelope } from '../src/shared/backupEnvelope';
import { readCloudBackupWithKey } from '../src/utils/cloudBackup';

const KEY = btoa(String.fromCharCode(...new Uint8Array(32).fill(7)));

describe('cloud and export envelope versions', () => {
    it('marks a legacy plaintext cloud backup so the UI can warn', async () => {
        const read = await readCloudBackupWithKey({ events: [] }, null);
        expect(read).toEqual({ status: 'ok', data: { events: [] }, plaintext: true });
    });
    it('writes v2 cloud metadata and still decrypts it', async () => {
        const sealed = await encryptCloudPayload('{"events":[]}', KEY);
        expect(sealed).toMatchObject({
            cloud: 1,
            v: 2,
            suite: 'A256GCM',
            kdf: 'PBKDF2-SHA256',
            iter: 600000,
        });
        expect(isCloudEncrypted(sealed)).toBe(true);
        expect(await decryptCloudPayload(sealed, KEY)).toBe('{"events":[]}');
    });

    it('opens legacy v1 ciphertext and never treats a future suite as plaintext', async () => {
        const sealed = await encryptCloudPayload('legacy', KEY);
        const legacy = { ...(sealed as unknown as Record<string, unknown>) };
        delete legacy.v;
        delete legacy.suite;
        delete legacy.kdf;
        delete legacy.iter;
        expect(readBackupEnvelope(legacy)).toEqual({ kind: 'encrypted', version: 1, iterations: 600000 });
        expect(await decryptCloudPayload(legacy, KEY)).toBe('legacy');

        const future = { ...legacy, v: 3, suite: 'ML-KEM-768' };
        expect(readBackupEnvelope(future)).toMatchObject({ kind: 'unsupported' });
        expect(await decryptCloudPayload(future, KEY)).toBeNull();

        const wrongSuite = { ...(sealed as unknown as Record<string, unknown>), suite: 'A128GCM' };
        expect(readBackupEnvelope(wrongSuite)).toMatchObject({ kind: 'unsupported' });
        expect(await decryptCloudPayload(wrongSuite, KEY)).toBeNull();
    });

    it('reports unsupported cloud revisions distinctly from a wrong key and plaintext', async () => {
        const sealed = await encryptCloudPayload('{"events":[1]}', KEY);
        await expect(readCloudBackupWithKey(sealed, KEY)).resolves.toEqual({
            status: 'ok',
            data: { events: [1] },
        });

        const future = { ...(sealed as unknown as Record<string, unknown>), v: 9 };
        await expect(readCloudBackupWithKey(future, KEY)).resolves.toEqual({ status: 'unsupported' });
        await expect(readCloudBackupWithKey({ events: [1] }, KEY)).resolves.toEqual({
            status: 'ok',
            data: { events: [1] },
            plaintext: true,
        });
        await expect(readCloudBackupWithKey('not json', KEY)).resolves.toEqual({ status: 'corrupt' });
    });

    it('deriveCloudKey accepts the envelope iteration count but clamps unsafe values', async () => {
        const normal = await deriveCloudKey('passphrase', 'user-1');
        expect(await deriveCloudKey('passphrase', 'user-1', 600000)).toBe(normal);
        expect(await deriveCloudKey('passphrase', 'user-1', 1e11)).toBe(normal);
    });

    it('writes v2 export metadata and opens files from older versions', async () => {
        const { data, password } = await encryptData('export body');
        const parsed = JSON.parse(data);
        expect(parsed).toMatchObject({ encrypted: true, v: 2, suite: 'A256GCM', iter: 600000 });
        expect(await decryptData(data, password)).toBe('export body');

        const legacy = { ...parsed };
        delete legacy.v;
        delete legacy.suite;
        expect(isSupportedExportEnvelope(legacy)).toBe(true);
        expect(await decryptData(JSON.stringify(legacy), password)).toBe('export body');
    });

    it('rejects unknown export suites instead of falling back', async () => {
        const { data, password } = await encryptData('export body');
        const parsed = JSON.parse(data);
        expect(await decryptData(JSON.stringify({ ...parsed, v: 3 }), password)).toBeNull();
        expect(await decryptData(JSON.stringify({ ...parsed, suite: 'future' }), password)).toBeNull();
    });
});
