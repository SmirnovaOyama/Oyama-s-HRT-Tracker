#!/usr/bin/env node
// Validate the synthetic production-scale database after migrations or seeding.
//
// Usage:
//   node scripts/pq-smoke/check-d1.mjs <path-to-d1.sqlite>

import { DatabaseSync } from 'node:sqlite';

const dbPath = process.argv[2];
if (!dbPath) {
    console.error('usage: node scripts/pq-smoke/check-d1.mjs <path-to-d1.sqlite>');
    process.exit(2);
}

const EXPECT = {
    users: 2748,
    content: 8459,
    contentBytes: 372_139_622,
    shares: 143,
    shareBytes: 3_460_301,
    sessions: 587,
    passkeys: 414,
    backupCodes: 4208,
    deletionLogs: 68,
    selfDeletions: 62,
    adminDeletions: 6,
    newUsers24h: 2,
    newUsers7d: 57,
    storageBytes: 375_599_923,
};

const db = new DatabaseSync(dbPath);
const failures = [];

function count(table) {
    return db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;
}

function sum(table, column) {
    return db.prepare(`SELECT COALESCE(SUM(LENGTH(${column})), 0) AS n FROM ${table}`).get().n;
}

function expect(name, actual, wanted) {
    if (actual !== wanted) failures.push(`${name}: got ${actual}, expected ${wanted}`);
}

const integrity = db.prepare('PRAGMA integrity_check').get();
if (integrity?.integrity_check !== 'ok') failures.push(`integrity_check: ${JSON.stringify(integrity)}`);

const counts = {
    users: count('users'),
    content: count('content'),
    shares: count('dosage_shares'),
    sessions: count('sessions'),
    passkeys: count('passkeys'),
    backupCodes: count('backup_codes'),
    deletionLogs: count('deletion_log'),
    selfDeletions: db.prepare("SELECT COUNT(*) AS n FROM deletion_log WHERE reason = 'self'").get().n,
    adminDeletions: db.prepare("SELECT COUNT(*) AS n FROM deletion_log WHERE reason = 'admin'").get().n,
    newUsers24h: db
        .prepare("SELECT COUNT(*) AS n FROM users WHERE id != 'admin' AND created_at >= unixepoch() - 86400")
        .get().n,
    newUsers7d: db
        .prepare("SELECT COUNT(*) AS n FROM users WHERE id != 'admin' AND created_at >= unixepoch() - 604800")
        .get().n,
};

const bytes = {
    content: sum('content', 'data'),
    shares: sum('dosage_shares', 'snapshot_json'),
    storage: db.prepare('SELECT bytes FROM storage_usage WHERE id = 1').get().bytes,
};

const perUser = db
    .prepare('SELECT MAX(n) AS max_content FROM (SELECT COUNT(*) AS n FROM content GROUP BY user_id)')
    .get();
const perUserShares = db
    .prepare('SELECT MAX(n) AS max_shares FROM (SELECT COUNT(*) AS n FROM dosage_shares GROUP BY user_id)')
    .get();

expect('users', counts.users, EXPECT.users);
expect('content rows', counts.content, EXPECT.content);
expect('content bytes', bytes.content, EXPECT.contentBytes);
expect('share rows', counts.shares, EXPECT.shares);
expect('share bytes', bytes.shares, EXPECT.shareBytes);
expect('sessions', counts.sessions, EXPECT.sessions);
expect('passkeys', counts.passkeys, EXPECT.passkeys);
expect('backup codes', counts.backupCodes, EXPECT.backupCodes);
expect('deletion logs', counts.deletionLogs, EXPECT.deletionLogs);
expect('self deletions', counts.selfDeletions, EXPECT.selfDeletions);
expect('admin deletions', counts.adminDeletions, EXPECT.adminDeletions);
expect('new users 24h', counts.newUsers24h, EXPECT.newUsers24h);
expect('new users 7d', counts.newUsers7d, EXPECT.newUsers7d);
expect('storage_usage.bytes', bytes.storage, EXPECT.storageBytes);
if (perUser.max_content > 5) failures.push(`max content rows per user: ${perUser.max_content}`);
if (perUserShares.max_shares > 20) failures.push(`max shares per user: ${perUserShares.max_shares}`);

const report = {
    database: dbPath,
    integrity: integrity?.integrity_check,
    counts,
    bytes,
    limits: {
        maxContentRowsPerUser: perUser.max_content,
        maxSharesPerUser: perUserShares.max_shares,
    },
    failures,
};

console.log(JSON.stringify(report, null, 2));
db.close();
if (failures.length > 0) process.exit(1);
