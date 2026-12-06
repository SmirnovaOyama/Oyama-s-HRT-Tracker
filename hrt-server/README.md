# hrt-raw-server

The optional TLS 1.3 adapter for the `hrt/1` protocol, with per-request
device signatures. It is **disabled by default** and is not available on
Cloudflare Workers/Pages or other edge platforms that cannot expose a raw
TLS listener.

The web app remains the source of truth for accounts, pairing requests,
devices, holds, and trusted IPs. This process only owns the TLS listener,
the framed protocol, and the allowlisted loopback bridge to
`/api/tool/v1/*`. It stores no health data and no account database.

## Status

The transport, framing, allowlists, device-signature authorization, web
pairing endpoints, and the CLI raw client are implemented. The listener
remains off until an operator enables it and configures the server
certificate and service token.

## Running

Generate a server certificate, private key, and service token on the
persistent volume:

```sh
install -d -m 700 /data/hrt
openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 \
  -nodes -keyout /data/hrt/server-key.pem \
  -out /data/hrt/server-cert.pem -days 365 \
  -subj "/CN=hrt.example.com"
chmod 600 /data/hrt/server-key.pem
openssl rand -base64 48 > /data/hrt/service-token
chmod 600 /data/hrt/service-token
```

Environment:

```text
HRT_RAW_ENABLED=1
HRT_RAW_PORT=9443
HRT_RAW_CERT=/data/hrt/server-cert.pem
HRT_RAW_KEY=/data/hrt/server-key.pem
HRT_SERVICE_TOKEN_FILE=/data/hrt/service-token
HRT_WEB_ORIGIN=http://127.0.0.1:8787
HRT_RAW_MAX_CONNECTIONS=8
# Pairing is unauthenticated on the wire; bound it per source address.
HRT_PAIR_STARTS_PER_MINUTE=10
# The web app also needs HRT_IP_KEY, base64 of 32 random bytes, to encrypt
# pairing IPs at rest. Docker generates and persists it when omitted.
HRT_IP_KEY=<base64-32-bytes>
```

`HRT_WEB_ORIGIN` must stay on loopback. The TLS private key and the service
token must be mode `0600`; the process refuses to start otherwise. The
web app must accept the same service token on its internal
`/api/tool/v1/hrt/*` endpoints. Docker writes `HRT_RAW_ENABLED`,
`HRT_SERVICE_TOKEN`, and `HRT_IP_KEY` into the worker's `.dev.vars`; the
raw server reads the same token file from the volume.

Start manually:

```sh
HRT_RAW_ENABLED=1 ... node hrt-server/server.mjs
```

In Docker the entrypoint starts this process only when
`HRT_RAW_ENABLED=1`; otherwise the image behaves as before. If the raw
server exits, the container exits rather than serving a half-disabled
deployment.

## Wire protocol

The canonical request transcript is
`hrt-request-v1\n<method>\n<path>\n<sha256(body)>\n<authorization>\n<if-match>`.
A `request` frame carries the device certificate and a P-256 ECDSA-SHA256
signature over that transcript; the server verifies it and asks the web app
to authorize the certificate's SHA-256 DER fingerprint. A device that paired
with a hybrid key must also send `device_pq_signature`, an ML-DSA-65
signature over `hrt-request-pq-v1\n<canonical>`. Missing or invalid PQ
signatures fail closed; a hybrid device cannot fall back to P-256 only.

Pairing accepts optional `device_pq_public_key` and `device_pq_proof` fields.
The proof covers the certificate fingerprint, the PQ key fingerprint, the
normalized username and the code hash. The raw server verifies it before
forwarding and marks the request with `x-hrt-pq-auth` so the web app stores
a PQ key only after verification.

The exact transcript, key sizes, migration columns and compatibility rules
are in [`../docs/hrt-protocol/PQ_MIGRATION.md`](../docs/hrt-protocol/PQ_MIGRATION.md).
Frames are a 4-byte big-endian length plus one JSON envelope, capped at
24 MiB. Only `pair.start`, `pair.poll`, `ping`, and allowlisted
`/api/tool/v1/*` requests are accepted.

## Limits

- ALPN `hrt/1`; TLS 1.3 only.
- Maximum 8 concurrent connections by default; each frame is bounded to
  24 MiB.
- `pair.start` is limited to 10 frames per source IP per minute by default;
  excess frames get `RATE_LIMITED` and are never forwarded to the web app.
- Idle timeout 30 seconds; backend timeout 30 seconds; handshake timeout
  15 seconds.
- No redirects, no compression, no pipelining, no general forward proxy.

## Tests

```sh
node node_modules/vitest/vitest.mjs run tests/hrtServer.test.ts
```

The test generates short-lived self-signed certificates in a temporary
directory with the `openssl` CLI; no private key is committed to the
repository. The suite is skipped when `openssl` is unavailable.
