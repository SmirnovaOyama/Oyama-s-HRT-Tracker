/**
 * Shape and version metadata for cloud-backup envelopes.
 *
 * This module deliberately does not decrypt anything. The browser owns the
 * cloud key; the server only needs to tell an encrypted backup apart from an
 * old plaintext row so it can refuse new cleartext uploads without rejecting
 * revisions written before encryption existed.
 *
 * The outer `cloud: 1` discriminator is frozen. Older clients only recognise
 * `cloud === 1`; writing `cloud: 2` would make them treat a new ciphertext as
 * legacy plaintext. New metadata is therefore additive: `v`, `suite`, `kdf`
 * and `iter` sit next to the old fields.
 */

export const CLOUD_ENVELOPE_VERSION = 2;
export const CLOUD_ENVELOPE_SUITE = 'A256GCM';
export const CLOUD_ENVELOPE_KDF = 'PBKDF2-SHA256';
export const CLOUD_ENVELOPE_ITERATIONS = 600000;
export const MIN_CLOUD_KDF_ITERATIONS = 100000;
export const MAX_CLOUD_KDF_ITERATIONS = 1000000;

export interface CloudEnvelopeV1 {
    cloud: 1;
    iv: string;
    data: string;
}

export interface CloudEnvelopeV2 extends CloudEnvelopeV1 {
    v: 2;
    suite: typeof CLOUD_ENVELOPE_SUITE;
    kdf: typeof CLOUD_ENVELOPE_KDF;
    iter: number;
}

export type CloudEnvelope = CloudEnvelopeV1 | CloudEnvelopeV2;

export type BackupEnvelopeRead =
    | { kind: 'encrypted'; version: 1 | 2; iterations: number }
    | { kind: 'plaintext' }
    | { kind: 'unsupported'; reason: string }
    | { kind: 'invalid'; reason: string };

const BASE64_IV = /^[A-Za-z0-9+/]{16}$/;
const BASE64_DATA = /^[A-Za-z0-9+/]+={0,2}$/;

function isObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validIterations(value: unknown): value is number {
    return (
        typeof value === 'number' &&
        Number.isSafeInteger(value) &&
        value >= MIN_CLOUD_KDF_ITERATIONS &&
        value <= MAX_CLOUD_KDF_ITERATIONS
    );
}

/**
 * Classify a stored cloud value.
 *
 * - `plaintext`: no `cloud` field, i.e. a legacy cleartext revision. Readable
 *   by the app, rejected on new uploads when enforcement is on.
 * - `encrypted`: a v1 or supported v2 bundle. `iterations` is the KDF cost to
 *   use when the caller still has a password rather than a cached key.
 * - `unsupported`: the value claims to be a cloud bundle but uses a version,
 *   suite or KDF this client cannot safely read. Never treat it as plaintext.
 * - `invalid`: malformed encrypted-shaped data. Read paths report corrupt.
 */
export function readBackupEnvelope(value: unknown): BackupEnvelopeRead {
    if (!isObject(value)) return { kind: 'plaintext' };

    if (!Object.prototype.hasOwnProperty.call(value, 'cloud')) return { kind: 'plaintext' };

    if (value.cloud !== 1) {
        return { kind: 'unsupported', reason: `Unsupported cloud envelope discriminator: ${String(value.cloud)}` };
    }
    if (typeof value.iv !== 'string' || typeof value.data !== 'string') {
        return { kind: 'invalid', reason: 'Encrypted cloud backup is missing iv or data' };
    }

    if (value.v === undefined) {
        // Version 1 carries no algorithm metadata. Its fixed format is the
        // original AES-256-GCM bundle; a SHA-256 IV is 16 base64 characters
        // and GCM output is at least the 16-byte tag.
        if (!BASE64_IV.test(value.iv) || !BASE64_DATA.test(value.data) || value.data.length < 24) {
            return { kind: 'invalid', reason: 'Malformed version 1 cloud backup' };
        }
        return { kind: 'encrypted', version: 1, iterations: CLOUD_ENVELOPE_ITERATIONS };
    }

    if (value.v !== CLOUD_ENVELOPE_VERSION) {
        return { kind: 'unsupported', reason: `Unsupported cloud backup version: ${String(value.v)}` };
    }
    if (value.suite !== CLOUD_ENVELOPE_SUITE) {
        return { kind: 'unsupported', reason: `Unsupported cloud backup suite: ${String(value.suite)}` };
    }
    if (value.kdf !== CLOUD_ENVELOPE_KDF) {
        return { kind: 'unsupported', reason: `Unsupported cloud backup KDF: ${String(value.kdf)}` };
    }
    if (!validIterations(value.iter)) {
        return { kind: 'unsupported', reason: 'Cloud backup KDF iteration count is outside the supported range' };
    }
    if (!BASE64_IV.test(value.iv) || !BASE64_DATA.test(value.data) || value.data.length < 24) {
        return { kind: 'invalid', reason: 'Malformed version 2 cloud backup' };
    }

    return { kind: 'encrypted', version: 2, iterations: value.iter };
}

/** True only for a valid cloud envelope, never for legacy plaintext. */
export function isCloudEnvelope(value: unknown): value is CloudEnvelope {
    return readBackupEnvelope(value).kind === 'encrypted';
}

/** The export-file envelope is JSON with `encrypted: true`; v2 adds `v` and `suite`. */
export const BACKUP_EXPORT_ENVELOPE_VERSION = 2;
export const BACKUP_EXPORT_SUITE = 'A256GCM';

/** Reject an export claiming a future/foreign algorithm instead of decoding it as legacy. */
export function isSupportedExportEnvelope(value: unknown): boolean {
    if (!isObject(value) || !value.encrypted) return true;
    if (value.v === undefined) return true;
    return value.v === BACKUP_EXPORT_ENVELOPE_VERSION && value.suite === BACKUP_EXPORT_SUITE;
}
