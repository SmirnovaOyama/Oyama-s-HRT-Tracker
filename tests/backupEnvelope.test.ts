import { describe, expect, it } from 'vitest';
import { readBackupEnvelope } from '../src/shared/backupEnvelope';

const v2 = {
    cloud: 1,
    v: 2,
    suite: 'A256GCM',
    kdf: 'PBKDF2-SHA256',
    iter: 600000,
    iv: 'AAAAAAAAAAAAAAAA',
    data: 'A'.repeat(24),
};

describe('cloud backup envelope classifier', () => {
    it('recognises v1 and v2 ciphertext', () => {
        expect(readBackupEnvelope({ cloud: 1, iv: 'AAAAAAAAAAAAAAAA', data: 'A'.repeat(24) })).toEqual({
            kind: 'encrypted',
            version: 1,
            iterations: 600000,
        });
        expect(readBackupEnvelope(v2)).toEqual({ kind: 'encrypted', version: 2, iterations: 600000 });
    });

    it('treats only values without a cloud discriminator as legacy plaintext', () => {
        expect(readBackupEnvelope({ events: [] })).toEqual({ kind: 'plaintext' });
        expect(readBackupEnvelope('plain string')).toEqual({ kind: 'plaintext' });
        expect(readBackupEnvelope({ cloud: 2, iv: 'AAAAAAAAAAAAAAAA', data: 'A'.repeat(24) })).toMatchObject({
            kind: 'unsupported',
        });
    });

    it('rejects future versions, suites, KDFs and iteration counts', () => {
        for (const value of [
            { ...v2, v: 3 },
            { ...v2, suite: 'A128GCM' },
            { ...v2, kdf: 'scrypt' },
            { ...v2, iter: 1 },
            { ...v2, iter: 10_000_000 },
            { ...v2, iter: 1e11 },
        ]) {
            expect(readBackupEnvelope(value)).toMatchObject({ kind: 'unsupported' });
        }
    });

    it('rejects malformed encrypted-shaped data as invalid, not plaintext', () => {
        for (const value of [
            { cloud: 1 },
            { cloud: 1, iv: 'short', data: 'A'.repeat(24) },
            { cloud: 1, iv: 'AAAAAAAAAAAAAAAA', data: '!' },
            { ...v2, data: 'A' },
            { ...v2, iv: 'not-base64' },
        ]) {
            expect(readBackupEnvelope(value)).toMatchObject({ kind: 'invalid' });
        }
    });
});
