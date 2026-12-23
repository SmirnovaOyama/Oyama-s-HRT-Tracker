import { beforeEach, describe, expect, it } from 'vitest';
import bcrypt from 'bcryptjs';
import worker, { type Env } from '../src/server/worker';
import { generateTOTPSecret, hmacSha256Hex, hotp } from '../src/server/totp';
import { d1, hasSqlite, migratedDatabase, type SqliteDatabase } from './sqliteD1';

// Security-sensitive account changes must prove the second factor, not only
// the password. A live session plus a password is not enough to replace the
// recovery codes, enrol a new passkey, remove an existing one, or change the
// password on an account that already has a second factor.

const JWT_SECRET = 'K7fQ2vRm9pLxT4wYzA6bC1dE8fG3hJ5n';
const PASSWORD = 'violet harbor tiny lantern';
const NEW_PASSWORD = 'cobalt meadow orange river';

let db: SqliteDatabase;
let env: Env;
let token = '';
let totpSecret = '';
const ctx = { waitUntil: () => {}, passThroughOnException: () => {} } as unknown as Parameters<typeof worker.fetch>[2];

const call = async (
    path: string,
    init: { method?: string; body?: unknown; token?: string; headers?: Record<string, string> } = {},
) => {
    const headers: Record<string, string> = { ...(init.headers ?? {}) };
    if (init.body !== undefined) headers['Content-Type'] = 'application/json';
    if (init.token) headers.Authorization = `Bearer ${init.token}`;
    const response = await worker.fetch(
        new Request(`https://example.com${path}`, {
            method: init.method ?? (init.body !== undefined ? 'POST' : 'GET'),
            headers,
            ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
        }),
        env,
        ctx,
    );
    const text = await response.text();
    return { response, body: text ? (JSON.parse(text) as Record<string, any>) : null };
};

const currentTotp = () => hotp(totpSecret, Math.floor(Date.now() / 30_000));

// Minimal CBOR encoder for the WebAuthn attestation object and COSE key the
// passkey route parses. Only the shapes this route accepts are supported.
const head = (major: number, length: number): number[] => {
    if (length < 24) return [(major << 5) | length];
    if (length < 256) return [(major << 5) | 24, length];
    throw new Error('test CBOR length too large');
};
const cborInt = (value: number): number[] => (value >= 0 ? head(0, value) : head(1, -1 - value));
const cborBytes = (value: Uint8Array): number[] => [...head(2, value.length), ...value];
const cborText = (value: string): number[] => {
    const bytes = new TextEncoder().encode(value);
    return [...head(3, bytes.length), ...bytes];
};
const cborMap = (entries: Array<[number[], number[]]>): number[] => {
    const out = head(5, entries.length);
    for (const [key, value] of entries) out.push(...key, ...value);
    return out;
};

const makeRegistration = async () => {
    const options = await call('/api/user/passkey/register-options', { method: 'POST', token });
    expect(options.response.status).toBe(200);
    const challenge = options.body!.challenge as string;
    const challengeToken = options.body!.challengeToken as string;
    const rpId = options.body!.rp.id as string;

    const keys = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const jwk = await crypto.subtle.exportKey('jwk', keys.privateKey);
    const x = Uint8Array.from(Buffer.from(jwk.x!, 'base64url'));
    const y = Uint8Array.from(Buffer.from(jwk.y!, 'base64url'));

    const credentialId = crypto.getRandomValues(new Uint8Array(16));
    const clientDataJSON = Buffer.from(
        JSON.stringify({ type: 'webauthn.create', challenge, origin: 'https://example.com' }),
    ).toString('base64url');

    const coseKey = cborMap([
        [cborInt(1), cborInt(2)],
        [cborInt(3), cborInt(-7)],
        [cborInt(-1), cborInt(1)],
        [cborInt(-2), cborBytes(x)],
        [cborInt(-3), cborBytes(y)],
    ]);
    const rpIdHash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(rpId)));
    const authData = new Uint8Array([
        ...rpIdHash,
        0x45, // user present + user verified + attested credential data
        0,
        0,
        0,
        0, // signature counter
        ...new Uint8Array(16), // AAGUID
        (credentialId.length >> 8) & 0xff,
        credentialId.length & 0xff,
        ...credentialId,
        ...coseKey,
    ]);
    const attestationObject = Buffer.from(
        cborMap([
            [cborText('fmt'), cborText('none')],
            [cborText('attStmt'), cborMap([])],
            [cborText('authData'), cborBytes(authData)],
        ]),
    ).toString('base64url');

    return {
        privateKey: keys.privateKey,
        challengeToken,
        credentialId: Buffer.from(credentialId).toString('base64url'),
        credential: {
            id: Buffer.from(credentialId).toString('base64url'),
            response: { clientDataJSON, attestationObject },
        },
    };
};

// WebCrypto signs ECDSA as raw r||s; WebAuthn authenticators send DER.
const rawSigToDer = (raw: Uint8Array): Uint8Array => {
    const int = (bytes: Uint8Array) => {
        let i = 0;
        while (i < bytes.length - 1 && bytes[i] === 0) i += 1;
        const trimmed = bytes.slice(i);
        const body = trimmed[0] & 0x80 ? [0, ...trimmed] : [...trimmed];
        return [0x02, body.length, ...body];
    };
    const seq = [...int(raw.slice(0, 32)), ...int(raw.slice(32))];
    return Uint8Array.from([0x30, seq.length, ...seq]);
};

const makeStepUpAssertion = async (privateKey: CryptoKey, credentialId: string, counter: number) => {
    const options = await call('/api/user/passkey/step-up-options', { method: 'POST', token, body: {} });
    expect(options.response.status).toBe(200);
    const challenge = options.body!.challenge as string;
    const clientDataBytes = new TextEncoder().encode(
        JSON.stringify({ type: 'webauthn.get', challenge, origin: 'https://example.com' }),
    );
    const rpIdHash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('example.com')));
    const authData = new Uint8Array([
        ...rpIdHash,
        0x05,
        (counter >>> 24) & 0xff,
        (counter >>> 16) & 0xff,
        (counter >>> 8) & 0xff,
        counter & 0xff,
    ]);
    const clientHash = new Uint8Array(await crypto.subtle.digest('SHA-256', clientDataBytes));
    const signed = new Uint8Array([...authData, ...clientHash]);
    const raw = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, privateKey, signed));
    return {
        challengeToken: options.body!.challengeToken as string,
        credential: {
            id: credentialId,
            response: {
                clientDataJSON: Buffer.from(clientDataBytes).toString('base64url'),
                authenticatorData: Buffer.from(authData).toString('base64url'),
                signature: Buffer.from(rawSigToDer(raw)).toString('base64url'),
            },
        },
    };
};

describe.skipIf(!hasSqlite)('second-factor step-up for account changes', () => {
    beforeEach(async () => {
        db = migratedDatabase();
        db.prepare('INSERT INTO users (id, username, password_hash) VALUES (?, ?, ?)').run(
            'user-1',
            'Alice',
            bcrypt.hashSync(PASSWORD, 4),
        );
        env = { DB: d1(db), JWT_SECRET } as unknown as Env;
        const login = await call('/api/login', { body: { username: 'Alice', password: PASSWORD } });
        token = login.body?.token as string;
        expect(token).not.toBe('');
        totpSecret = generateTOTPSecret();
        db.prepare('UPDATE users SET totp_secret = ? WHERE id = ?').run(totpSecret, 'user-1');
    });

    it('requires a current second factor before replacing backup codes', async () => {
        const refused = await call('/api/user/2fa/backup-codes/generate', {
            token,
            body: { password: PASSWORD },
        });
        expect(refused.response.status).toBe(403);
        expect(refused.body?.code).toBe('STEP_UP_REQUIRED');
        expect((db.prepare('SELECT COUNT(*) AS n FROM backup_codes').get() as { n: number }).n).toBe(0);

        const accepted = await call('/api/user/2fa/backup-codes/generate', {
            token,
            body: { password: PASSWORD, totp_code: await currentTotp() },
        });
        expect(accepted.response.status).toBe(200);
        expect(accepted.body?.codes).toHaveLength(8);
        expect((db.prepare('SELECT COUNT(*) AS n FROM backup_codes').get() as { n: number }).n).toBe(8);
    });

    it('requires a current second factor before changing the password', async () => {
        const refused = await call('/api/user/password', {
            token,
            body: { currentPassword: PASSWORD, newPassword: NEW_PASSWORD },
        });
        expect(refused.response.status).toBe(403);
        expect(refused.body?.code).toBe('STEP_UP_REQUIRED');
        const before = db.prepare('SELECT password_hash FROM users WHERE id = ?').get('user-1') as {
            password_hash: string;
        };
        expect(bcrypt.compareSync(PASSWORD, before.password_hash)).toBe(true);
        expect(bcrypt.compareSync(NEW_PASSWORD, before.password_hash)).toBe(false);

        const accepted = await call('/api/user/password', {
            token,
            body: {
                currentPassword: PASSWORD,
                newPassword: NEW_PASSWORD,
                totp_code: await currentTotp(),
            },
        });
        expect(accepted.response.status).toBe(200);
        const after = db.prepare('SELECT password_hash FROM users WHERE id = ?').get('user-1') as {
            password_hash: string;
        };
        expect(bcrypt.compareSync(NEW_PASSWORD, after.password_hash)).toBe(true);
    });

    it('requires a current second factor before deleting a passkey', async () => {
        db.prepare(
            'INSERT INTO passkeys (id, user_id, credential_id, public_key_x, public_key_y, counter, device_name) VALUES (?, ?, ?, ?, ?, ?, ?)',
        ).run('passkey-1', 'user-1', 'credential-1', 'x', 'y', 0, 'test');

        const refused = await call('/api/user/passkeys/passkey-1', {
            method: 'DELETE',
            token,
            body: { password: PASSWORD },
        });
        expect(refused.response.status).toBe(403);
        expect(refused.body?.code).toBe('STEP_UP_REQUIRED');
        expect((db.prepare('SELECT COUNT(*) AS n FROM passkeys').get() as { n: number }).n).toBe(1);

        const accepted = await call('/api/user/passkeys/passkey-1', {
            method: 'DELETE',
            token,
            body: { password: PASSWORD, totp_code: await currentTotp() },
        });
        expect(accepted.response.status).toBe(200);
        expect((db.prepare('SELECT COUNT(*) AS n FROM passkeys').get() as { n: number }).n).toBe(0);
    });

    it('rejects a replayed passkey registration challenge', async () => {
        const registration = await makeRegistration();
        const step = Math.floor(Date.now() / 30_000);
        const first = await call('/api/user/passkey/register', {
            token,
            body: { ...registration, password: PASSWORD, totp_code: await hotp(totpSecret, step) },
        });
        expect(first.response.status).toBe(201);

        // A new TOTP step reaches the challenge check instead of being stopped
        // by the one-time TOTP check.
        const replay = await call('/api/user/passkey/register', {
            token,
            body: { ...registration, password: PASSWORD, totp_code: await hotp(totpSecret, step + 1) },
        });
        expect(replay.response.status).toBe(400);
        expect(replay.body?.code).toBe('INVALID_REQUEST');
        expect((db.prepare('SELECT COUNT(*) AS n FROM passkeys').get() as { n: number }).n).toBe(1);
    });

    it('keeps a passkey registration challenge after a wrong password so the user can retry', async () => {
        const registration = await makeRegistration();

        const wrong = await call('/api/user/passkey/register', {
            token,
            body: { ...registration, password: 'not the right password', totp_code: await currentTotp() },
        });
        expect(wrong.response.status).toBe(401);
        expect(wrong.body?.code).toBe('INVALID_CREDENTIALS');
        expect((db.prepare('SELECT COUNT(*) AS n FROM passkeys').get() as { n: number }).n).toBe(0);

        const retried = await call('/api/user/passkey/register', {
            token,
            body: { ...registration, password: PASSWORD, totp_code: await currentTotp() },
        });
        expect(retried.response.status).toBe(201);
        expect((db.prepare('SELECT COUNT(*) AS n FROM passkeys').get() as { n: number }).n).toBe(1);
    });

    it('requires a current second factor before enrolling a new passkey', async () => {
        const registration = await makeRegistration();

        const refused = await call('/api/user/passkey/register', {
            token,
            body: {
                challengeToken: registration.challengeToken,
                credential: registration.credential,
                deviceName: 'attacker device',
                password: PASSWORD,
            },
        });
        expect(refused.response.status).toBe(403);
        expect(refused.body?.code).toBe('STEP_UP_REQUIRED');
        expect((db.prepare('SELECT COUNT(*) AS n FROM passkeys').get() as { n: number }).n).toBe(0);

        const accepted = await call('/api/user/passkey/register', {
            token,
            body: {
                challengeToken: registration.challengeToken,
                credential: registration.credential,
                deviceName: 'laptop',
                password: PASSWORD,
                totp_code: await currentTotp(),
            },
        });
        expect(accepted.response.status).toBe(201);
        expect((db.prepare('SELECT COUNT(*) AS n FROM passkeys').get() as { n: number }).n).toBe(1);
    });

    it('leaves password-only changes available when the account has no second factor', async () => {
        db.prepare('UPDATE users SET totp_secret = NULL WHERE id = ?').run('user-1');
        const accepted = await call('/api/user/password', {
            token,
            body: { currentPassword: PASSWORD, newPassword: NEW_PASSWORD },
        });
        expect(accepted.response.status).toBe(200);
        const after = db.prepare('SELECT password_hash FROM users WHERE id = ?').get('user-1') as {
            password_hash: string;
        };
        expect(bcrypt.compareSync(NEW_PASSWORD, after.password_hash)).toBe(true);
    });

    it('requires a second factor before deleting a passkey-only account', async () => {
        db.prepare('UPDATE users SET totp_secret = NULL WHERE id = ?').run('user-1');
        db.prepare(
            'INSERT INTO passkeys (id, user_id, credential_id, public_key_x, public_key_y, counter, device_name) VALUES (?, ?, ?, ?, ?, ?, ?)',
        ).run('passkey-1', 'user-1', 'credential-1', 'x', 'y', 0, 'test');
        const backupCode = 'ABCD-EFGH-IJKL';
        const codeHash = await hmacSha256Hex(JWT_SECRET, backupCode.replace(/-/g, '').toLowerCase());
        db.prepare('INSERT INTO backup_codes (id, user_id, code_hash) VALUES (?, ?, ?)').run(
            'code-1',
            'user-1',
            codeHash,
        );

        const refused = await call('/api/user/me', {
            method: 'DELETE',
            token,
            body: { password: PASSWORD },
        });
        expect(refused.response.status).toBe(403);
        expect(refused.body?.code).toBe('STEP_UP_REQUIRED');
        expect((db.prepare('SELECT COUNT(*) AS n FROM users WHERE id = ?').get('user-1') as { n: number }).n).toBe(1);

        const accepted = await call('/api/user/me', {
            method: 'DELETE',
            token,
            body: { password: PASSWORD, backup_code: backupCode },
        });
        expect(accepted.response.status).toBe(200);
        expect((db.prepare('SELECT COUNT(*) AS n FROM users WHERE id = ?').get('user-1') as { n: number }).n).toBe(0);
    });

    it('allows password-only account deletion when no second factor exists', async () => {
        db.prepare('UPDATE users SET totp_secret = NULL WHERE id = ?').run('user-1');
        const accepted = await call('/api/user/me', {
            method: 'DELETE',
            token,
            body: { password: PASSWORD },
        });
        expect(accepted.response.status).toBe(200);
        expect((db.prepare('SELECT COUNT(*) AS n FROM users WHERE id = ?').get('user-1') as { n: number }).n).toBe(0);
    });

    it('requires a second factor before enrolling TOTP on a passkey-only account', async () => {
        db.prepare('UPDATE users SET totp_secret = NULL WHERE id = ?').run('user-1');
        db.prepare(
            'INSERT INTO passkeys (id, user_id, credential_id, public_key_x, public_key_y, counter, device_name) VALUES (?, ?, ?, ?, ?, ?, ?)',
        ).run('passkey-1', 'user-1', 'credential-1', 'x', 'y', 0, 'test');
        const secret = generateTOTPSecret();
        const refused = await call('/api/user/2fa/enable', {
            token,
            body: { secret, code: hotp(secret, Math.floor(Date.now() / 30_000)), password: PASSWORD },
        });
        expect(refused.response.status).toBe(403);
        expect(refused.body?.code).toBe('STEP_UP_REQUIRED');
        const row = db.prepare('SELECT totp_secret FROM users WHERE id = ?').get('user-1') as {
            totp_secret: string | null;
        };
        expect(row.totp_secret).toBeNull();
    });

    it('accepts a passkey as the second factor for a password change on a passkey-only account', async () => {
        const registration = await makeRegistration();
        const enrolled = await call('/api/user/passkey/register', {
            token,
            body: { ...registration, password: PASSWORD, totp_code: await currentTotp() },
        });
        expect(enrolled.response.status).toBe(201);
        db.prepare('UPDATE users SET totp_secret = NULL WHERE id = ?').run('user-1');

        const assertion = await makeStepUpAssertion(registration.privateKey, registration.credentialId, 1);
        const accepted = await call('/api/user/password', {
            token,
            body: { currentPassword: PASSWORD, newPassword: NEW_PASSWORD, passkey_assertion: assertion },
        });
        expect(accepted.response.status).toBe(200);
        const after = db.prepare('SELECT password_hash FROM users WHERE id = ?').get('user-1') as {
            password_hash: string;
        };
        expect(bcrypt.compareSync(NEW_PASSWORD, after.password_hash)).toBe(true);

        // The same assertion cannot be spent twice.
        const replay = await call('/api/user/password', {
            token,
            body: { currentPassword: NEW_PASSWORD, newPassword: PASSWORD, passkey_assertion: assertion },
        });
        expect(replay.response.status).toBe(401);
        expect(replay.body?.code).toBe('TWO_FACTOR_INVALID');
    });

    it('rejects a passkey step-up assertion signed by a different key', async () => {
        const registration = await makeRegistration();
        const enrolled = await call('/api/user/passkey/register', {
            token,
            body: { ...registration, password: PASSWORD, totp_code: await currentTotp() },
        });
        expect(enrolled.response.status).toBe(201);
        const other = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
        const forged = await makeStepUpAssertion(other.privateKey, registration.credentialId, 1);
        const refused = await call('/api/user/password', {
            token,
            body: { currentPassword: PASSWORD, newPassword: NEW_PASSWORD, passkey_assertion: forged },
        });
        expect(refused.response.status).toBe(401);
        expect(refused.body?.code).toBe('TWO_FACTOR_INVALID');
    });

    it('lets a passkey-only account confirm its other security changes with the passkey', async () => {
        const registration = await makeRegistration();
        const enrolled = await call('/api/user/passkey/register', {
            token,
            body: { ...registration, password: PASSWORD, totp_code: await currentTotp() },
        });
        expect(enrolled.response.status).toBe(201);
        db.prepare('UPDATE users SET totp_secret = NULL WHERE id = ?').run('user-1');
        let counter = 1;
        const prove = () => makeStepUpAssertion(registration.privateKey, registration.credentialId, counter++);

        const regenerated = await call('/api/user/2fa/backup-codes/generate', {
            token,
            body: { password: PASSWORD, passkey_assertion: await prove() },
        });
        expect(regenerated.response.status).toBe(200);

        const secret = generateTOTPSecret();
        const totpOn = await call('/api/user/2fa/enable', {
            token,
            body: {
                secret,
                code: await hotp(secret, Math.floor(Date.now() / 30_000)),
                password: PASSWORD,
                passkey_assertion: await prove(),
            },
        });
        expect(totpOn.response.status).toBe(200);

        const pk = db.prepare('SELECT id FROM passkeys WHERE user_id = ?').get('user-1') as { id: string };
        const removed = await call(`/api/user/passkeys/${pk.id}`, {
            method: 'DELETE',
            token,
            body: { password: PASSWORD, passkey_assertion: await prove() },
        });
        expect(removed.response.status).toBe(200);
        expect((db.prepare('SELECT COUNT(*) AS n FROM passkeys').get() as { n: number }).n).toBe(0);
    });

    it('offers no passkey step-up challenge to an account without a passkey', async () => {
        const options = await call('/api/user/passkey/step-up-options', { method: 'POST', token, body: {} });
        expect(options.response.status).toBe(404);
    });

    it('rate-limits HRT pairing management per account', async () => {
        for (let i = 0; i < 10; i += 1) {
            const allowed = await call('/api/hrt/status', { token });
            expect(allowed.response.status).not.toBe(429);
        }
        const limited = await call('/api/hrt/status', { token });
        expect(limited.response.status).toBe(429);
        expect(limited.body?.code).toBe('RATE_LIMITED');
    });

    it('removes HRT and login-backoff rows when the account is deleted', async () => {
        db.prepare('UPDATE users SET totp_secret = NULL WHERE id = ?').run('user-1');
        db.prepare(
            'INSERT INTO hrt_devices (id, user_id, fingerprint, name, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)',
        ).run('device-1', 'user-1', 'f'.repeat(64), 'phone', 1, 9_999_999_999);
        db.prepare(
            'INSERT INTO hrt_trusted_ips (id, user_id, ip_encrypted, family, prefix, label, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        ).run('ip-1', 'user-1', 'cipher', 4, 32, 'home', 1);
        db.prepare(
            'INSERT INTO hrt_pair_requests (id, username_key, user_id, device_fingerprint, device_name, code_hash, poll_secret_hash, status, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        ).run(
            'pair-1',
            'alice',
            'user-1',
            'f'.repeat(64),
            'phone',
            'c'.repeat(64),
            'p'.repeat(64),
            'pending',
            1,
            9_999_999_999,
        );
        db.prepare('INSERT INTO login_backoff (account, failed_attempts) VALUES (?, ?)').run('alice', 3);

        const accepted = await call('/api/user/me', { method: 'DELETE', token, body: { password: PASSWORD } });
        expect(accepted.response.status).toBe(200);

        for (const table of ['hrt_devices', 'hrt_trusted_ips', 'hrt_pair_requests', 'login_backoff']) {
            const row = db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number };
            expect(row.n, table).toBe(0);
        }
    });

    it('rate-limits repeated passkey option lookups for one username', async () => {
        for (let i = 0; i < 10; i += 1) {
            const allowed = await call('/api/auth/passkey-options', { body: { username: 'Alice' } });
            expect(allowed.response.status).toBe(200);
        }
        const limited = await call('/api/auth/passkey-options', { body: { username: 'Alice' } });
        expect(limited.response.status).toBe(429);
    });

    it('rate-limits repeated passkey registration option requests', async () => {
        for (let i = 0; i < 10; i += 1) {
            const allowed = await call('/api/user/passkey/register-options', { method: 'POST', token });
            expect(allowed.response.status).toBe(200);
        }
        const limited = await call('/api/user/passkey/register-options', { method: 'POST', token });
        expect(limited.response.status).toBe(429);
        expect(limited.body?.code).toBe('RATE_LIMITED');
    });

    it('rate-limits repeated passkey step-up option requests', async () => {
        db.prepare(
            'INSERT INTO passkeys (id, user_id, credential_id, public_key_x, public_key_y, counter, device_name) VALUES (?, ?, ?, ?, ?, ?, ?)',
        ).run('passkey-1', 'user-1', 'credential-1', 'x', 'y', 0, 'test');

        for (let i = 0; i < 10; i += 1) {
            const allowed = await call('/api/user/passkey/step-up-options', { method: 'POST', token, body: {} });
            expect(allowed.response.status).toBe(200);
        }
        const limited = await call('/api/user/passkey/step-up-options', { method: 'POST', token, body: {} });
        expect(limited.response.status).toBe(429);
        expect(limited.body?.code).toBe('RATE_LIMITED');
    });

    it('spends the same bcrypt work on the env-managed Admin row as on an unknown name', async () => {
        env.ADMIN_USERNAME = 'admin';
        env.ADMIN_PASSWORD = 'operator-secret';
        // A successful admin login is what creates the env-managed row.
        const adminLogin = await call('/api/login', { body: { username: 'Admin', password: 'operator-secret' } });
        expect(adminLogin.response.status).toBe(200);
        const timeLogin = async (username: string) => {
            const started = performance.now();
            const response = await call('/api/login', { body: { username, password: 'wrong-password' } });
            expect(response.response.status).toBe(401);
            return performance.now() - started;
        };
        const admin = await timeLogin('Admin');
        const missing = await timeLogin('NoSuchPerson');
        expect(admin).toBeGreaterThan(missing * 0.5);
    });
});
