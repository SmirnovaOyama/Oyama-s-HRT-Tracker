# Post-quantum migration contract (rc9, finalized in rc10)

Status: implemented and shipped in `1.6.0` (2026-12-07; rc10 was the final
candidate). This document is the implemented contract, not a
proposal. Merging into `main` requires explicit maintainer agreement; the
release must not introduce another format or algorithm change.

This document separates three different claims that are easy to conflate:

1. **Health payload confidentiality is already post-quantum-safe.** Cloud
   backups, export files and share snapshots use AES-256-GCM with a
   256-bit key. Grover's algorithm only halves the nominal bit strength, so
   AES-256 remains a 128-bit-class symmetric target. PBKDF2-SHA256, SHA-256,
   HMAC-SHA256 and JWT HS256 are likewise symmetric primitives.
2. **Public-key authentication is where quantum computers matter.** The
   hrt/1 device certificate is P-256 ECDSA, WebAuthn passkeys are P-256, and
   F2F OpenPGP keys are typically Ed25519/Cv25519. These are Shor-vulnerable.
   rc9 adds a hybrid ML-DSA-65 half to hrt/1 device authentication without
   replacing the P-256 identity.
3. **Transport is a separate layer.** Tor onion services and I2P tunnels are
   not post-quantum transports. A TLS reverse proxy can negotiate
   X25519MLKEM768 for key exchange where the edge supports it, but the
   certificate chain and PKI remain classical. Do not describe the deployment
   as fully post-quantum.

The migration is deliberately hybrid and versioned. It does not panic-replace
AES, PBKDF2, P-256 passkeys, or the existing wire version.

## Envelope v2

Outer discriminators stay unchanged so existing clients continue to recognize
ciphertext:

- cloud backup: `cloud: 1`
- share snapshot: `e2ee: 1`
- wrapped share key: `cloud: 1`

New writes add only additive fields:

```json
{
  "cloud": 1,
  "v": 2,
  "suite": "A256GCM",
  "kdf": "PBKDF2-SHA256",
  "iter": 600000,
  "iv": "...",
  "data": "..."
}
```

Export files keep `encrypted: true`, `salt`, `iter`, `iv`, and `data`, and add
`v: 2` plus `suite: "A256GCM"`. Legacy exports without `v` remain readable.

Rules:

- Readers accept v1 and v2. Unknown `cloud` values, future `v`, unknown
  `suite`/`kdf`, and out-of-range iteration counts are reported as
  `unsupported`, never treated as plaintext.
- Do not write `cloud: 2` while an old client may still read the row: old
  clients only recognize `cloud === 1` and would treat a new envelope as
  legacy plaintext.
- Cloud backup v2 deliberately does not add AAD yet. Old clients decrypt with
  no AAD, and breaking them is not an acceptable migration cost. Share
  envelopes keep their existing AAD strings
  (`hrt-share-snapshot-v1`, `hrt-share-key-v1`).
- Web `POST /api/content` accepts a cleartext upload from an older client for
  compatibility, returns `warning: PLAINTEXT_BACKUP`, and the next save from
  an updated client encrypts the row. Unknown envelope versions still fail
  with `UNSUPPORTED_ENCRYPTION`, malformed envelopes with
  `INVALID_ENCRYPTION`. `ENFORCE_ENCRYPTED_BACKUPS=1` restores the strict
  `ENCRYPTION_REQUIRED` reject. Legacy plaintext rows stay readable.
  The external `/api/tool/v1/snapshot` route remains opaque for CLI
  compatibility.
- `ENFORCE_ENCRYPTED_BACKUPS=0` is an emergency rollback switch, not a normal
  deployment mode.

## hrt/1 hybrid device authentication

### Capability

`/api/tool/v1/version` returns:

```json
{
  "hrt": {
    "supported": true,
    "version": 1,
    "pq": true
  }
}
```

`version` stays `1` for wire compatibility. A client that understands hybrid
authentication must check `pq === true`; an old server omits the field and
must be treated as P-256-only. `/api/hrt/capability` also exposes `pq` for the
web UI.

### Pairing

The existing pairing request is extended with two optional fields:

```json
{
  "username": "Alice",
  "code_hash": "<64 lowercase hex characters>",
  "device_certificate": "<PEM>",
  "device_name": "laptop",
  "client_version": "hrt-tool/...",
  "device_pq_public_key": "<base64 ML-DSA-65 public key>",
  "device_pq_proof": "<base64 ML-DSA-65 signature>"
}
```

The proof signs this exact UTF-8 transcript, with `\n` between lines:

```text
hrt-pair-pq-v1
<sha256(certificate DER), lowercase hex>
<sha256(ML-DSA-65 public key bytes), lowercase hex>
<username.trim().toLowerCase()>
<code_hash.toLowerCase()>
```

Sizes are fixed:

- ML-DSA-65 public key: 1952 bytes, 2604 base64 characters.
- ML-DSA-65 signature: 3309 bytes, 4412 base64 characters.

The raw adapter verifies the proof before forwarding the request. It then adds
`x-hrt-pq-auth: p256+ml-dsa-65` and `x-hrt-pq-fingerprint: <hex>` to the
service-token call. The web pairing route stores the public key only when that
header is present and the fingerprint matches. A direct service-token call
with PQ fields but no verified header is rejected with `PQ_NOT_VERIFIED`.

Approval copies the key to `hrt_devices` and sets
`auth_scheme = 'p256+ml-dsa-65'`. A P-256-only pair stays on
`auth_scheme = 'p256'`.

### Per-request authentication

The P-256 certificate and `device_signature` are still required. A hybrid
device also sends:

```text
device_pq_signature = ML-DSA-65.Sign(
  secretKey,
  "hrt-request-pq-v1\n" + canonical
)
```

where `canonical` is exactly the existing P-256 transcript:

```text
hrt-request-v1
<method>
<path>
<sha256(body), lowercase hex>
<authorization header or empty>
<if-match header or empty>
```

Verification order on the raw adapter:

1. P-256 certificate signature.
2. `/api/tool/v1/hrt/device/authorize` lookup, which returns
   `{ ok, userId, authScheme, pqPublicKey, pqKeyFingerprint }`.
3. If `authScheme` is `p256+ml-dsa-65`, ML-DSA-65 verification over the
   transcript above.

A hybrid device with a missing or malformed PQ signature fails with
`PQ_SIGNATURE_REQUIRED`; a bad signature fails with `PQ_SIGNATURE_INVALID`.
There is no fallback to P-256-only for a hybrid device. Unknown authentication
schemes and inconsistent stored keys fail with `NOT_AUTHORIZED`. The
authorization record is cached for 10 seconds, not just a boolean.

### Storage and migration

`migrations/0020_hrt_device_pq.sql` adds:

- `hrt_devices.auth_scheme TEXT NOT NULL DEFAULT 'p256'`
- `hrt_devices.pq_public_key TEXT`
- `hrt_devices.pq_key_fingerprint TEXT`
- `hrt_pair_requests.pq_public_key TEXT`
- `hrt_pair_requests.pq_key_fingerprint TEXT`

Existing rows migrate as `p256` and keep working. The migration is additive;
rolling the application binary back does not require a down migration.

Re-pairing rules:

- P-256 device + updated client: upgrade to hybrid on approval.
- Hybrid device + old client: rejected with `PQ_REQUIRED`; it cannot be
  silently downgraded.
- Hybrid device + updated client with a new PQ key: allowed only through a
  fresh pairing request and the normal password + second-factor approval.
- A per-request key swap is impossible; requests always use the key stored on
  the device row.

### Error codes

- `PQ_NOT_VERIFIED`: service caller tried to store a PQ key without the raw
  adapter's verification header.
- `PQ_REQUIRED`: an existing hybrid device tried to re-pair without a PQ key.
- `PQ_SIGNATURE_REQUIRED`: a hybrid request omitted the PQ signature.
- `PQ_SIGNATURE_INVALID`: the PQ signature did not verify.
- `PQ_INVALID`: the pairing proof or key was malformed or did not cover the
  request.

## Performance and deployment

On Node 22.23.4, `@noble/post-quantum@0.7.1` measured about 3.8 ms per
ML-DSA-65 verify and 12.4 ms per sign on the development machine. The extra
verify happens once per hrt/1 request, after P-256 verification. If a
deployment finds that too expensive, the next step is connection or session
level caching with an explicit re-authentication rule. Never remove the
signature check or downgrade a hybrid device silently.

`@noble/post-quantum` is a server/test dependency. It is imported by
`hrt-server/server.mjs` and by tests, not by the browser application bundle.
The JS client lives in the separate HRT Tracker Tools repository
(`xunxunProjects/Oyama-s-HRT-Tracker-Tools`, not renamed) and
must implement the same transcript, key storage, and capability check.

## TLS

Where the edge or reverse proxy supports it, negotiate `X25519MLKEM768` (or
another hybrid group) for TLS 1.3. This protects key exchange against
harvest-now-decrypt-later. It does not make the certificate chain
post-quantum. Cloudflare's edge and public CA PKI remain classical today.
Document the negotiated group per deployment rather than claiming "PQ TLS".

## F2F and OpenPGP

The F2F service remains on OpenPGP for rc9. Its escrow private key is already
stored under AES-256-GCM with AAD bound to the key fingerprint. OpenPGP.js
does not provide a portable hybrid X25519 + ML-KEM / Ed25519 + ML-DSA key
format, so rc9 must not half-implement one.

The next F2F protocol version should define a hybrid recipient bundle:

- X25519 + ML-KEM-768 for key agreement.
- Ed25519 + ML-DSA-65 for signatures.
- Explicit algorithm identifiers and versioned ciphertext metadata.
- The existing fingerprint-verification ceremony stays; a PQ signature does
  not replace out-of-band fingerprint comparison.

## Tor and I2P

Tor and I2P users get the same AES-256-GCM payload confidentiality as
clearnet users. Their transport is still classical ECC and must not be
described as post-quantum.

Compatibility requirements:

- No forced HTTPS redirect and no `upgrade-insecure-requests` that breaks an
  HTTP onion/I2P mirror.
- `crypto.subtle` may be absent on a plain-HTTP origin; the noble fallback in
  `src/utils/cryptoCompat.ts` handles PBKDF2 and AES-GCM.
- `CompressionStream` may be absent; new shares are written with `z: 0`.
- `DecompressionStream` may be absent; `boundedDecompression.ts` lazily loads
  `fflate` and enforces the same 20 MiB share / 64 MiB backup ceiling. The
  fallback chunk is not in the PWA precache.
- WebAuthn may be absent; password + TOTP remains the required fallback.
- Service workers may be absent; the app must boot without registration.
- Share links minted on a `.onion` or `.i2p` origin keep that origin through
  `shareOriginFor`; they must not send the reader back to clearnet.
- The application must not require third-party network requests to boot.

## Non-claims

- This is not a full post-quantum rewrite.
- Passkeys remain P-256 and are not post-quantum.
- Cloud backup and share envelopes are not rollback-protected against a
  malicious server; confidentiality against a database leak or an honest-but-
  curious operator is the documented threat model.
- Legacy plaintext rows and legacy shares remain readable until retention or
  explicit deletion. New uploads from the current web client are encrypted; the
  web API still accepts plaintext from older clients during the 1.6
  compatibility window, returns `PLAINTEXT_BACKUP`, and stores it unless
  `ENFORCE_ENCRYPTED_BACKUPS=1`. The tool API is an opaque compatibility
  surface. This is not proof that every stored byte is encrypted.
