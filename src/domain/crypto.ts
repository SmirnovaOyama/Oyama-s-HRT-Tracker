import { aesGcmDecrypt, aesGcmEncrypt, pbkdf2Sha256, randomBytes } from '../utils/cryptoCompat';
import { MAX_DECOMPRESSED_BACKUP_BYTES, decompressGzipWithLimit } from '../services/boundedDecompression';
import {
    BACKUP_EXPORT_ENVELOPE_VERSION,
    BACKUP_EXPORT_SUITE,
    CLOUD_ENVELOPE_ITERATIONS,
    CLOUD_ENVELOPE_KDF,
    CLOUD_ENVELOPE_SUITE,
    CLOUD_ENVELOPE_VERSION,
    isSupportedExportEnvelope,
    readBackupEnvelope,
    type CloudEnvelope,
} from '../../backupEnvelope';

// --- Compression Utilities ---

export async function decompressData(
    base64: string,
    maxOutputBytes: number = MAX_DECOMPRESSED_BACKUP_BYTES,
): Promise<string> {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(await decompressGzipWithLimit(bytes, maxOutputBytes));
}

// --- Encryption Utils ---
// Web Crypto where the page has it, the @noble fallback on a plain-http
// self-host (see src/utils/cryptoCompat.ts). Output is identical either way.

async function generateKey(password: string, salt: Uint8Array, iterations: number = 600000) {
    return pbkdf2Sha256(new TextEncoder().encode(password), salt, iterations, 32);
}

function buffToBase64(buff: Uint8Array): string {
    const bin = Array.from(buff, byte => String.fromCharCode(byte)).join('');
    return btoa(bin);
}

function base64ToBuff(b64: string): Uint8Array {
    const bin = atob(b64);
    return Uint8Array.from(bin, c => c.charCodeAt(0));
}

export async function encryptData(text: string, customPassword?: string): Promise<{ data: string; password: string }> {
    const password = customPassword || buffToBase64(randomBytes(12));
    const salt = randomBytes(16);
    const iv = randomBytes(12);
    const iterations = CLOUD_ENVELOPE_ITERATIONS;
    const key = await generateKey(password, salt, iterations);
    const encrypted = await aesGcmEncrypt(key, iv, new TextEncoder().encode(text));

    const bundle = {
        encrypted: true,
        v: BACKUP_EXPORT_ENVELOPE_VERSION,
        suite: BACKUP_EXPORT_SUITE,
        iv: buffToBase64(iv),
        salt: buffToBase64(salt),
        iter: iterations,
        data: buffToBase64(encrypted),
    };
    return {
        data: JSON.stringify(bundle),
        password,
    };
}

export async function decryptData(jsonString: string, password: string): Promise<string | null> {
    try {
        const bundle = JSON.parse(jsonString);
        if (!bundle.encrypted) return jsonString;

        // A future/foreign suite must fail closed. Treating an unknown suite
        // as the legacy AES-GCM shape would only produce a confusing auth
        // failure, or worse, invite a fallback that silently downgrades.
        if (!isSupportedExportEnvelope(bundle)) return null;

        const salt = base64ToBuff(bundle.salt);
        const iv = base64ToBuff(bundle.iv);
        const data = base64ToBuff(bundle.data);
        // The iteration count comes out of the file being imported, so it is
        // attacker-controlled. A positivity check alone let `"iter": 1e11`
        // through to PBKDF2, where it never returns — the import silently hangs
        // forever with no error and no way to cancel. Bounded to the range this
        // app actually writes (600k today, 100k in older exports).
        const declaredIter = bundle.iter;
        const iterations =
            typeof declaredIter === 'number' &&
            Number.isSafeInteger(declaredIter) &&
            declaredIter >= 100000 &&
            declaredIter <= 1000000
                ? declaredIter
                : 100000;

        const key = await generateKey(password, salt, iterations);
        const decrypted = await aesGcmDecrypt(key, iv, data);
        return new TextDecoder().decode(decrypted);
    } catch (e) {
        console.error(e);
        return null;
    }
}

// --- Cloud (end-to-end) encryption ---
// Cloud backups are encrypted client-side with a key derived from the login
// password so the server/admin can never read the plaintext health data.
// The salt is the user's stable id, so the key is consistent across devices
// and survives username changes (a password change re-derives a new key).

export type CloudBundle = CloudEnvelope;

// Derive the AES-GCM key from the password + a stable per-user salt,
// returning the raw key bytes (base64) for caching on this device. The raw key
// can decrypt backups but cannot be used to authenticate, so caching it is
// strictly safer than caching the password itself.
export async function deriveCloudKey(
    password: string,
    userId: string,
    iterations: number = CLOUD_ENVELOPE_ITERATIONS,
): Promise<string> {
    const enc = new TextEncoder();
    const safeIterations =
        Number.isSafeInteger(iterations) && iterations >= 100000 && iterations <= 1000000
            ? iterations
            : CLOUD_ENVELOPE_ITERATIONS;
    const raw = await pbkdf2Sha256(
        enc.encode(password),
        enc.encode(`hrt-cloud-v1:${userId}`),
        safeIterations,
        32,
    );
    return buffToBase64(raw);
}

export function isCloudEncrypted(obj: any): obj is CloudBundle {
    return readBackupEnvelope(obj).kind === 'encrypted';
}

export async function encryptCloudPayload(plaintext: string, rawKeyB64: string): Promise<CloudBundle> {
    const iv = randomBytes(12);
    const encrypted = await aesGcmEncrypt(base64ToBuff(rawKeyB64), iv, new TextEncoder().encode(plaintext));
    return {
        // Frozen legacy discriminator: older clients only recognise `cloud: 1`.
        cloud: 1,
        v: CLOUD_ENVELOPE_VERSION,
        suite: CLOUD_ENVELOPE_SUITE,
        kdf: CLOUD_ENVELOPE_KDF,
        iter: CLOUD_ENVELOPE_ITERATIONS,
        iv: buffToBase64(iv),
        data: buffToBase64(encrypted),
    };
}

export async function decryptCloudPayload(bundle: any, rawKeyB64: string): Promise<string | null> {
    try {
        const envelope = readBackupEnvelope(bundle);
        if (envelope.kind !== 'encrypted') return null;
        const decrypted = await aesGcmDecrypt(
            base64ToBuff(rawKeyB64),
            base64ToBuff(bundle.iv),
            base64ToBuff(bundle.data),
        );
        return new TextDecoder().decode(decrypted);
    } catch (e) {
        return null;
    }
}
