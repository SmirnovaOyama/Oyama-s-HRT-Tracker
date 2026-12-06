-- Hybrid device authentication for the hrt/1 raw transport.
--
-- A device that pairs with a post-quantum key keeps its existing P-256
-- certificate identity and signs every request with both keys. Existing
-- devices stay on the p256 scheme until they re-pair with an updated client.

ALTER TABLE hrt_devices ADD COLUMN auth_scheme TEXT NOT NULL DEFAULT 'p256';
ALTER TABLE hrt_devices ADD COLUMN pq_public_key TEXT;
ALTER TABLE hrt_devices ADD COLUMN pq_key_fingerprint TEXT;

ALTER TABLE hrt_pair_requests ADD COLUMN pq_public_key TEXT;
ALTER TABLE hrt_pair_requests ADD COLUMN pq_key_fingerprint TEXT;
