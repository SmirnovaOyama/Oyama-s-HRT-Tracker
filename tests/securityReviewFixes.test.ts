import { createSign, generateKeyPairSync } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it } from 'vitest';
import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import worker, { type Env } from '../worker';
import { b64urlEncode, verifyPasskeyAssertion } from '../src/server/webauthn';
import { hotp } from '../src/server/totp';
import { d1, hasSqlite, migratedDatabase, type SqliteDatabase } from './sqliteD1';

// Regression coverage for the defensive review: an admin token must die when
// its session row is gone or the operator password changes, a new share must
// not be stored in plaintext, a missing avatar must not reveal whether the
// username exists, and a passkey assertion without user verification must not
// open a session — including one that would skip TOTP.

const JWT_SECRET = 'K7fQ2vRm9pLxT4wYzA6bC1dE8fG3hJ5n';
const OTHER_SECRET = 'm4QpL8sT2vYcR6nB9wE3aF7hJ1kD5xZ0';
const ADMIN_PASSWORD = 'quiet maple orbit 73';
const PASSWORD = 'violet harbor tiny lantern';
const TOTP_SECRET = 'JBSWY3DPEHPK3PXP';
const ctx = { waitUntil: () => {}, passThroughOnException: () => {} } as unknown as Parameters<typeof worker.fetch>[2];

let db: SqliteDatabase;
let env: Env;

const call = async (
    path: string,
    init: { method?: string; body?: unknown; token?: string; headers?: Record<string, string> } = {},
    target: Env = env,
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
        target,
        ctx,
    );
    const text = await response.text();
    return { response, body: text ? (JSON.parse(text) as Record<string, any>) : null };
};

function sessionEnv(secret: string): Env {
    const prepare = (sql: string) => {
        const statement = {
            bind: () => statement,
            first: async () => {
                if (sql.includes('FROM sessions WHERE id')) return { last_used_at: Math.floor(Date.now() / 1000) };
                throw new Error(`unexpected first() query: ${sql}`);
            },
            run: async () => ({ meta: { changes: 0 } }),
        };
        return statement;
    };
    return { DB: { prepare }, JWT_SECRET: secret } as unknown as Env;
}

describe('JWT secret rotation', () => {
    it('verifies a token with the secret on this request, not a secret cached earlier', async () => {
        await worker.fetch(new Request('https://example.com/api/tool/v1/version'), sessionEnv(JWT_SECRET), ctx);
        const token = await new SignJWT({ sub: 'user-1', username: 'Alice', role: 'user', sid: 'sid-rotated' })
            .setProtectedHeader({ alg: 'HS256' })
            .setIssuedAt()
            .setExpirationTime('1h')
            .sign(new TextEncoder().encode(OTHER_SECRET));
        const response = await call('/api/tool/v1/me', { token }, sessionEnv(OTHER_SECRET));
        expect(response.response.status).toBe(200);
    });
});

describe.skipIf(!hasSqlite)('admin session revocation', () => {
    beforeEach(() => {
        db = migratedDatabase();
        env = {
            DB: d1(db),
            JWT_SECRET,
            ADMIN_USERNAME: 'admin',
            ADMIN_PASSWORD,
        } as unknown as Env;
    });

    it('stops accepting an admin token after its session row is removed', async () => {
        const login = await call('/api/login', { body: { username: 'admin', password: ADMIN_PASSWORD } });
        expect(login.response.status).toBe(200);
        const token = login.body?.token as string;
        expect(db.prepare("SELECT COUNT(*) AS n FROM sessions WHERE user_id = 'admin'").get()).toEqual({ n: 1 });

        expect((await call('/api/admin/users', { token })).response.status).toBe(200);
        db.prepare("DELETE FROM sessions WHERE user_id = 'admin'").run();
        const revoked = await call('/api/admin/users', { token });
        expect(revoked.response.status).toBe(401);
        expect(revoked.body?.code).toBe('SESSION_INVALID');
    });

    it('stops accepting an admin token after ADMIN_PASSWORD changes', async () => {
        const login = await call('/api/login', { body: { username: 'admin', password: ADMIN_PASSWORD } });
        const token = login.body?.token as string;
        const rotated = {
            ...env,
            ADMIN_PASSWORD: 'orbit maple quiet 73',
        } as Env;
        const response = await call('/api/admin/users', { token }, rotated);
        expect(response.response.status).toBe(401);
        expect(response.body?.code).toBe('SESSION_INVALID');
    });
});

describe.skipIf(!hasSqlite)('encrypted share creates', () => {
    beforeEach(async () => {
        db = migratedDatabase();
        db.prepare('INSERT INTO users (id, username, password_hash) VALUES (?, ?, ?)').run(
            'user-1',
            'Alice',
            bcrypt.hashSync(PASSWORD, 4),
        );
        env = { DB: d1(db), JWT_SECRET } as unknown as Env;
    });

    it('refuses a new share that arrives as a plaintext snapshot', async () => {
        const login = await call('/api/login', { body: { username: 'Alice', password: PASSWORD } });
        const created = await call('/api/shares', {
            token: login.body?.token as string,
            body: {
                snapshot: {
                    version: 1,
                    mode: 'transfem',
                    timezone: 'UTC',
                    createdAt: Date.now(),
                    events: [],
                    simulation: null,
                },
                expiresAt: Date.now() + 86_400_000,
            },
        });
        expect(created.response.status).toBe(400);
        expect(created.body?.code).toBe('INVALID_SNAPSHOT');
        expect(db.prepare('SELECT COUNT(*) AS n FROM dosage_shares').get()).toEqual({ n: 0 });
    });
});

describe.skipIf(!hasSqlite)('public avatar existence', () => {
    beforeEach(() => {
        db = migratedDatabase();
        db.prepare('INSERT INTO users (id, username, password_hash) VALUES (?, ?, ?)').run(
            'user-1',
            'Alice',
            bcrypt.hashSync(PASSWORD, 4),
        );
        env = {
            DB: d1(db),
            JWT_SECRET,
            AVATAR_BUCKET: { get: async () => null },
        } as unknown as Env;
    });

    it('returns the same empty response for a known account and an unknown name', async () => {
        const known = await call('/api/user/avatar/Alice');
        const unknown = await call('/api/user/avatar/nobody-here');
        expect(known.response.status).toBe(204);
        expect(unknown.response.status).toBe(known.response.status);
        expect(unknown.body).toBeNull();
    });
});

describe('passkey user verification', () => {
    it('rejects an assertion that only proves the user was present', async () => {
        const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
        const jwk = publicKey.export({ format: 'jwk' }) as { x: string; y: string };
        const clientData = new TextEncoder().encode(
            JSON.stringify({ type: 'webauthn.get', challenge: 'challenge', origin: 'https://example.com' }),
        );
        const rpIdHash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('example.com')));
        const auth = new Uint8Array(37);
        auth.set(rpIdHash);
        auth[32] = 0x01;
        auth[36] = 1;
        const clientHash = new Uint8Array(await crypto.subtle.digest('SHA-256', clientData));
        const signed = Buffer.concat([Buffer.from(auth), Buffer.from(clientHash)]);
        const der = createSign('SHA256').update(signed).end().sign(privateKey);
        await expect(
            verifyPasskeyAssertion(
                b64urlEncode(clientData),
                b64urlEncode(auth),
                b64urlEncode(der),
                jwk.x,
                jwk.y,
                0,
                'https://example.com',
                'example.com',
                'challenge',
            ),
        ).rejects.toThrow(/verification/i);
    });
});

describe.skipIf(!hasSqlite)('passkey login and TOTP', () => {
    const credentialId = 'cred-review-1';

    async function enroll(flags: number) {
        const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
        const jwk = publicKey.export({ format: 'jwk' }) as { x: string; y: string };
        db.prepare(
            'INSERT INTO passkeys (id, user_id, credential_id, public_key_x, public_key_y, counter) VALUES (?, ?, ?, ?, ?, 0)',
        ).run('pk-1', 'user-1', credentialId, jwk.x, jwk.y);
        return { privateKey, flags };
    }

    async function assertion(privateKey: ReturnType<typeof generateKeyPairSync>['privateKey'], flags: number) {
        const options = await call('/api/auth/passkey-options', { body: { username: 'Alice' } });
        const challenge = options.body?.challenge as string;
        const clientData = new TextEncoder().encode(
            JSON.stringify({ type: 'webauthn.get', challenge, origin: 'https://example.com' }),
        );
        const rpIdHash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('example.com')));
        const auth = new Uint8Array(37);
        auth.set(rpIdHash);
        auth[32] = flags;
        auth[36] = 1;
        const clientHash = new Uint8Array(await crypto.subtle.digest('SHA-256', clientData));
        const signature = createSign('SHA256')
            .update(Buffer.concat([Buffer.from(auth), Buffer.from(clientHash)]))
            .end()
            .sign(privateKey);
        return {
            challengeToken: options.body?.challengeToken as string,
            credential: {
                id: credentialId,
                response: {
                    clientDataJSON: b64urlEncode(clientData),
                    authenticatorData: b64urlEncode(auth),
                    signature: b64urlEncode(signature),
                },
            },
        };
    }

    beforeEach(() => {
        db = migratedDatabase();
        db.prepare('INSERT INTO users (id, username, password_hash, totp_secret) VALUES (?, ?, ?, ?)').run(
            'user-1',
            'Alice',
            bcrypt.hashSync(PASSWORD, 4),
            TOTP_SECRET,
        );
        env = { DB: d1(db), JWT_SECRET } as unknown as Env;
    });

    it('does not issue a session for a verified passkey until the TOTP code is accepted', async () => {
        const { privateKey } = await enroll(0x05);
        const proved = await assertion(privateKey, 0x05);
        const missing = await call('/api/auth/passkey-verify', { body: proved });
        expect(missing.response.status).toBe(401);
        expect(missing.body?.code).toBe('TWO_FACTOR_REQUIRED');
        expect(db.prepare('SELECT COUNT(*) AS n FROM sessions').get()).toEqual({ n: 0 });

        const wrong = await call('/api/auth/passkey-verify', {
            body: { ...proved, totp_code: '000000' },
        });
        expect(wrong.response.status).toBe(401);
        expect(wrong.body?.code).toBe('TWO_FACTOR_INVALID');

        const step = Math.floor(Date.now() / 1000 / 30);
        const accepted = await call('/api/auth/passkey-verify', {
            body: { ...proved, totp_code: await hotp(TOTP_SECRET, step) },
        });
        expect(accepted.response.status).toBe(200);
        expect(typeof accepted.body?.token).toBe('string');
        const claims = await jwtVerify(accepted.body?.token as string, new TextEncoder().encode(JWT_SECRET), {
            algorithms: ['HS256'],
        });
        expect(claims.payload.sub).toBe('user-1');
    });

    it('rejects a presence-only assertion even when the account has no TOTP', async () => {
        db.prepare('UPDATE users SET totp_secret = NULL WHERE id = ?').run('user-1');
        const { privateKey } = await enroll(0x01);
        const proved = await assertion(privateKey, 0x01);
        const response = await call('/api/auth/passkey-verify', { body: proved });
        expect(response.response.status).toBe(401);
        expect(db.prepare('SELECT COUNT(*) AS n FROM sessions').get()).toEqual({ n: 0 });
    });
});

describe('desktop shell policy', () => {
    const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

    it('sets a script-restricted CSP and does not allow opening external URLs', () => {
        const config = JSON.parse(readFileSync(resolve(root, 'src-tauri/tauri.conf.json'), 'utf8'));
        const cargo = readFileSync(resolve(root, 'src-tauri/Cargo.toml'), 'utf8');
        const csp = config.tauri.security.csp as string;
        expect(typeof csp).toBe('string');
        expect(csp).toContain("script-src 'self'");
        expect(csp).not.toContain('unsafe-eval');
        // The packaged app loads avatars from VITE_API_ORIGIN, which is a
        // different origin from the tauri:// bundle. Without an https source
        // here, every avatar is blocked by the CSP.
        const imgSrc = csp
            .split(';')
            .map(directive => directive.trim())
            .find(directive => directive.startsWith('img-src'));
        expect(imgSrc).toContain('https:');
        // Tauri falls back to the production csp during `tauri dev`, where
        // Vite injects an inline React refresh preamble. Relax only the dev
        // policy; the packaged app keeps script-src 'self'.
        const devCsp = config.tauri.security.devCsp as string;
        expect(typeof devCsp).toBe('string');
        expect(devCsp).toContain("script-src 'self' 'unsafe-inline'");
        expect(config.tauri.allowlist.shell.open).toBe(false);
        expect(cargo).not.toContain('shell-open');
    });
});
