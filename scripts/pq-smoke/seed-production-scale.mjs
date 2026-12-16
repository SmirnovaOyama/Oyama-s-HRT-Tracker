#!/usr/bin/env node
// Synthetic, production-scale seed for the PQ migration smoke test.
//
// This never reads real user data. It only reproduces the row counts and
// payload sizes visible on the public transparency page and the admin System
// panel so migrations and hot queries are exercised at the real size.
//
// Usage:
//   node scripts/pq-smoke/seed-production-scale.mjs <path-to-d1.sqlite>
//
// The database must be freshly migrated (0000..0019) and empty.

import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import bcrypt from 'bcryptjs';

const dbPath = process.argv[2];
if (!dbPath) {
    console.error('usage: node scripts/pq-smoke/seed-production-scale.mjs <path-to-d1.sqlite>');
    process.exit(2);
}

const TARGET_USERS = 2748; // includes the env-managed admin row
const TARGET_CONTENT_ROWS = 8459;
const TARGET_CONTENT_BYTES = 372_139_622; // 354.9 MiB, formatBytes() uses 1024
const TARGET_SHARE_ROWS = 143;
const TARGET_SHARE_BYTES = 3_460_301; // 3.3 MiB
const TARGET_SESSIONS = 587;
const TARGET_PASSKEYS = 414;
const TARGET_BACKUP_CODES = 4208;
const TARGET_DELETION_LOGS = 68;
const MAX_CONTENT_BYTES = 2 * 1024 * 1024;

const now = Math.floor(Date.now() / 1000);
const db = new DatabaseSync(dbPath);

function fail(message) {
    console.error(`seed: ${message}`);
    db.close();
    process.exit(1);
}

function tableCount(table) {
    return db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;
}

for (const table of ['users', 'content', 'dosage_shares', 'sessions', 'passkeys', 'backup_codes', 'deletion_log']) {
    if (tableCount(table) !== 0) fail(`${table} is not empty; use a fresh migrated database`);
}

// Deterministic PRNG so reruns have the same shape.
function mulberry32(a) {
    return function () {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
const rand = mulberry32(0x5eed1234);

function sha256Hex(value) {
    return createHash('sha256').update(value).digest('hex');
}

// Build exact-size payloads while keeping a skewed, realistic distribution.
// Weights are normalized to the byte target, so the sum is exact after the
// remainder pass; large backups stay under the 2 MiB cap.
function planSizes(targetBytes, count, { prefix, suffix, largeCount = 0, maxSize = MAX_CONTENT_BYTES }) {
    const weights = [];
    for (let i = 0; i < count; i++) {
        if (i < largeCount) {
            weights.push(28 + rand() * 12); // roughly 1.1-1.8 MiB at this scale
        } else {
            // Squared uniform: many small rows, a few medium ones.
            const u = rand();
            weights.push(0.25 + u * u * 2.75);
        }
    }
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    const sizes = weights.map(w => Math.floor((targetBytes * w) / totalWeight));

    // Make sure the JSON wrapper fits and the cap holds.
    const minSize = prefix.length + suffix.length + 64;
    for (let i = 0; i < sizes.length; i++) {
        sizes[i] = Math.max(minSize, Math.min(maxSize, sizes[i]));
    }

    let sum = sizes.reduce((a, b) => a + b, 0);
    let remaining = targetBytes - sum;
    if (remaining < 0) {
        // Remove bytes from rows that have headroom, starting with the largest.
        const order = sizes.map((_, i) => i).sort((a, b) => sizes[b] - sizes[a]);
        for (const i of order) {
            if (remaining >= 0) break;
            const room = sizes[i] - minSize;
            const take = Math.min(room, -remaining);
            sizes[i] -= take;
            remaining += take;
        }
    }
    if (remaining > 0) {
        // Add the remainder one byte at a time across rows with headroom.
        let changed = true;
        while (remaining > 0 && changed) {
            changed = false;
            for (let i = 0; i < sizes.length && remaining > 0; i++) {
                if (sizes[i] < maxSize) {
                    sizes[i]++;
                    remaining--;
                    changed = true;
                }
            }
        }
    }
    if (remaining !== 0) fail(`could not hit byte target (${remaining} left)`);
    return sizes;
}

function payloadOfSize(prefix, suffix, totalSize) {
    const bodyLen = totalSize - prefix.length - suffix.length;
    if (bodyLen < 0) throw new Error('size smaller than wrapper');
    return prefix + 'A'.repeat(bodyLen) + suffix;
}

try {
    db.exec('PRAGMA journal_mode = WAL');
    db.exec('PRAGMA synchronous = OFF');
    db.exec('PRAGMA foreign_keys = ON');
    db.exec('BEGIN IMMEDIATE');

    const insertUser = db.prepare('INSERT INTO users (id, username, password_hash, created_at) VALUES (?, ?, ?, ?)');
    const insertContent = db.prepare('INSERT INTO content (id, user_id, data, created_at) VALUES (?, ?, ?, ?)');
    const insertShare = db.prepare(
        `INSERT INTO dosage_shares
            (id, user_id, token_hash, snapshot_json, password_hash, expires_at, created_at,
             is_live, share_mode, updated_at, encrypted, key_wrapped, failed_attempts, locked_until)
         VALUES (?, ?, ?, ?, NULL, ?, ?, ?, NULL, ?, 1, ?, 0, NULL)`,
    );
    const insertSession = db.prepare(
        'INSERT INTO sessions (id, user_id, created_at, last_used_at, device_info, ip) VALUES (?, ?, ?, ?, ?, ?)',
    );
    const insertPasskey = db.prepare(
        `INSERT INTO passkeys
            (id, user_id, credential_id, public_key_x, public_key_y, counter, device_name, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    const insertBackupCode = db.prepare(
        'INSERT INTO backup_codes (id, user_id, code_hash, used_at, created_at) VALUES (?, ?, ?, NULL, ?)',
    );
    const insertDeletion = db.prepare(
        'INSERT INTO deletion_log (reason, user_created_at, deleted_at) VALUES (?, ?, ?)',
    );

    // 2,747 regular users plus the admin row. The public page excludes id='admin'.
    const userIds = [];
    userIds.push('admin');
    insertUser.run('admin', 'Admin', 'env_managed', now - 800 * 86400);
    for (let i = 1; i <= TARGET_USERS - 1; i++) {
        const id = `u${String(i).padStart(4, '0')}`;
        userIds.push(id);
        const username = i === 1 ? 'smoke' : `user${String(i).padStart(4, '0')}`;
        // First two accounts are <24h old; the next 55 complete the <7d window.
        let createdAt;
        if (i <= 2) createdAt = now - i * 3600;
        else if (i <= 57) createdAt = now - (25 * 3600 + (i - 3) * 2.5 * 3600);
        else createdAt = now - (7 * 86400 + Math.floor(rand() * 700 * 86400));
        const hash = i === 1 ? bcrypt.hashSync('Smoke-Password-123!', 10) : '$2b$10$' + 'x'.repeat(53);
        insertUser.run(id, username, hash, createdAt);
    }

    // 8,459 backups: 3 per user, plus one extra for the first 218 users.
    const contentSizes = planSizes(TARGET_CONTENT_BYTES, TARGET_CONTENT_ROWS, {
        prefix: '{"cloud":1,"iv":"AAAAAAAAAAAAAAAA","data":"',
        suffix: '"}',
        largeCount: 42,
    });
    let contentIndex = 0;
    for (let userIndex = 1; userIndex < userIds.length; userIndex++) {
        const userId = userIds[userIndex];
        const count = userIndex <= 218 ? 4 : 3;
        for (let j = 0; j < count; j++) {
            const size = contentSizes[contentIndex];
            const data = payloadOfSize('{"cloud":1,"iv":"AAAAAAAAAAAAAAAA","data":"', '"}', size);
            const createdAt = now - Math.floor(rand() * 180 * 86400) - j * 3600;
            insertContent.run(`c-${String(contentIndex).padStart(6, '0')}`, userId, data, createdAt);
            contentIndex++;
        }
    }
    if (contentIndex !== TARGET_CONTENT_ROWS) fail(`content rows ${contentIndex}`);

    // 143 encrypted shares. 20 are live and carry a wrapped key.
    const shareSizes = planSizes(TARGET_SHARE_BYTES, TARGET_SHARE_ROWS, {
        prefix: '{"e2ee":1,"z":0,"iv":"AAAAAAAAAAAAAAAA","data":"',
        suffix: '"}',
        largeCount: 2,
    });
    for (let i = 0; i < TARGET_SHARE_ROWS; i++) {
        const userId = userIds[1 + (i % (userIds.length - 1))];
        const live = i < 20 ? 1 : 0;
        const prefix =
            live === 1
                ? '{"e2ee":1,"z":0,"iv":"AAAAAAAAAAAAAAAA","data":"'
                : '{"e2ee":1,"z":1,"iv":"AAAAAAAAAAAAAAAA","data":"';
        const snapshot = payloadOfSize(prefix, '"}', shareSizes[i]);
        const wrapped = live ? '{"cloud":1,"iv":"AAAAAAAAAAAAAAAA","data":"AAAAAAAA"}' : null;
        insertShare.run(
            `share-${String(i).padStart(4, '0')}`,
            userId,
            sha256Hex(`share-token-${i}`),
            snapshot,
            now + 30 * 86400 + Math.floor(rand() * 300 * 86400),
            now - Math.floor(rand() * 60 * 86400),
            live,
            now - Math.floor(rand() * 3600),
            wrapped,
        );
    }

    // Active sessions, passkeys and backup codes.
    for (let i = 0; i < TARGET_SESSIONS; i++) {
        const userId = userIds[i % userIds.length];
        const createdAt = now - Math.floor(rand() * 6 * 86400);
        const lastUsed = now - Math.floor(rand() * 2 * 86400);
        insertSession.run(
            `s-${String(i).padStart(5, '0')}`,
            userId,
            createdAt,
            lastUsed,
            'Smoke Browser/1.0',
            '127.0.0.1',
        );
    }
    for (let i = 0; i < TARGET_PASSKEYS; i++) {
        // Start after u0500 so the known-password smoke account has no passkey
        // and can exercise the password-only login path.
        const userId = userIds[501 + (i % (userIds.length - 501))];
        insertPasskey.run(
            `pk-${String(i).padStart(5, '0')}`,
            userId,
            `cred-${String(i).padStart(5, '0')}`,
            'A'.repeat(43),
            'A'.repeat(43),
            0,
            'Smoke key',
            now - Math.floor(rand() * 300 * 86400),
        );
    }
    for (let i = 0; i < TARGET_BACKUP_CODES; i++) {
        const userId = userIds[1 + (i % 420)];
        insertBackupCode.run(
            `bc-${String(i).padStart(5, '0')}`,
            userId,
            sha256Hex(`backup-code-${i}`),
            now - Math.floor(rand() * 300 * 86400),
        );
    }

    for (let i = 0; i < TARGET_DELETION_LOGS; i++) {
        insertDeletion.run(
            i < 62 ? 'self' : 'admin',
            now - Math.floor(rand() * 700 * 86400),
            now - 8 * 86400 - Math.floor(rand() * 300 * 86400),
        );
    }

    db.exec('COMMIT');
    db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
} catch (error) {
    try {
        db.exec('ROLLBACK');
    } catch {}
    fail(error instanceof Error ? error.message : String(error));
}

const counts = {
    users: tableCount('users'),
    content: tableCount('content'),
    dosage_shares: tableCount('dosage_shares'),
    sessions: tableCount('sessions'),
    passkeys: tableCount('passkeys'),
    backup_codes: tableCount('backup_codes'),
    deletion_log: tableCount('deletion_log'),
};
const bytes = {
    content: db.prepare('SELECT COALESCE(SUM(LENGTH(data)), 0) AS n FROM content').get().n,
    shares: db.prepare('SELECT COALESCE(SUM(LENGTH(snapshot_json)), 0) AS n FROM dosage_shares').get().n,
    storage_usage: db.prepare('SELECT bytes FROM storage_usage WHERE id = 1').get().bytes,
};
console.log(
    JSON.stringify(
        {
            counts,
            bytes,
            targets: {
                contentBytes: TARGET_CONTENT_BYTES,
                shareBytes: TARGET_SHARE_BYTES,
                contentRows: TARGET_CONTENT_ROWS,
                shareRows: TARGET_SHARE_ROWS,
            },
        },
        null,
        2,
    ),
);

if (counts.users !== TARGET_USERS) fail(`users ${counts.users}`);
if (counts.content !== TARGET_CONTENT_ROWS) fail(`content ${counts.content}`);
if (counts.dosage_shares !== TARGET_SHARE_ROWS) fail(`shares ${counts.dosage_shares}`);
if (counts.sessions !== TARGET_SESSIONS) fail(`sessions ${counts.sessions}`);
if (counts.passkeys !== TARGET_PASSKEYS) fail(`passkeys ${counts.passkeys}`);
if (counts.backup_codes !== TARGET_BACKUP_CODES) fail(`backup codes ${counts.backup_codes}`);
if (counts.deletion_log !== TARGET_DELETION_LOGS) fail(`deletion log ${counts.deletion_log}`);
if (bytes.content !== TARGET_CONTENT_BYTES) fail(`content bytes ${bytes.content}`);
if (bytes.shares !== TARGET_SHARE_BYTES) fail(`share bytes ${bytes.shares}`);
if (bytes.storage_usage !== TARGET_CONTENT_BYTES + TARGET_SHARE_BYTES) fail(`storage_usage ${bytes.storage_usage}`);

db.close();
