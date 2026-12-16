-- Hot queries exercised by the production-scale smoke database.
-- Run with: sqlite3 "$DB" < scripts/pq-smoke/query-plan.sql

.headers on
.mode column

SELECT 'content list (user + created_at)' AS query;
EXPLAIN QUERY PLAN
SELECT id, created_at, LENGTH(data) AS data_size
FROM content
WHERE user_id = 'u0001'
ORDER BY created_at DESC
LIMIT 20;

SELECT 'content read by id and owner' AS query;
EXPLAIN QUERY PLAN
SELECT id, data, created_at
FROM content
WHERE id = 'c-000001' AND user_id = 'u0001';

SELECT 'share lookup by token hash' AS query;
EXPLAIN QUERY PLAN
SELECT id, snapshot_json, password_hash, expires_at
FROM dosage_shares
WHERE token_hash = '0000000000000000000000000000000000000000000000000000000000000000';

SELECT 'session lookup' AS query;
EXPLAIN QUERY PLAN
SELECT id, user_id, created_at, last_used_at
FROM sessions
WHERE id = 's-00001';

SELECT 'passkey lookup' AS query;
EXPLAIN QUERY PLAN
SELECT id, user_id, credential_id, public_key_x, public_key_y, counter
FROM passkeys
WHERE credential_id = 'cred-00001';

SELECT 'backup code lookup' AS query;
EXPLAIN QUERY PLAN
SELECT id
FROM backup_codes
WHERE user_id = 'u0001' AND code_hash = '0000000000000000000000000000000000000000000000000000000000000000' AND used_at IS NULL
LIMIT 1;

SELECT 'content per-user aggregate (admin page)' AS query;
EXPLAIN QUERY PLAN
SELECT user_id, COUNT(*) AS backup_count, MAX(created_at) AS last_backup_at, SUM(LENGTH(data)) AS total_backup_size
FROM content
WHERE user_id IN ('u0001', 'u0002', 'u0003', 'u0004', 'u0005')
GROUP BY user_id;
