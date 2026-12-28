# Deploy with Docker

> **Production: pin a published release tag.** The renamed repository currently
> has no published release tag (checked 2026-12-29); the old `v1.6.0` tag
> predates the rename and is not present here. Clone the default branch until a
> renamed release tag is published, then pin that tag. Do not deploy untagged
> commits once a release tag exists.

The container runs the complete app: the Worker API under Wrangler's local
workerd runtime, a local D1 database, R2-compatible avatar storage, and
optionally the `hrt://` raw server and F2F escrow. The runtime image includes
`ca-certificates`; workerd needs a system trust store to start. Data is kept in `./data` and
survives restarts. It does not connect to the Cloudflare production database or
bucket.

## Quick start

You need Git, Docker, and Docker Compose v2. The repository scripts can do the
first deploy:

```bash
git clone --depth 1 https://github.com/fantuanmtf/Transgender-HRT-Tracker.git
cd Transgender-HRT-Tracker
./scripts/Dependency-Detection.sh --docker   # read-only preflight
./scripts/docker-install.sh                  # asks: loopback, domain, or LAN
```

When a renamed release tag is published, replace the clone with a checkout of
that tag before deploying. The old `v1.6.0` tag is not on the renamed
repository; the current default branch includes the rename and may also carry
post-1.6.0 changes.

The Docker preflight checks the app version in `package.json`, the release tag,
Docker, Compose, the daemon, `.env`, `./data`, and the port. It does not require
Node.js on the host; the app and its build run inside the image. `scripts/docker-install.sh` creates `.env` with a generated
`JWT_SECRET` (mode 600), prepares `./data` for uid 1000, starts the stack, and
waits for `/api/transparency`. It never prints the secret and does not install
Docker itself. For unattended loopback installs use
`./scripts/docker-install.sh --yes --mode loopback`; `--dry-run` previews the plan.

For a public domain, keep the app on loopback and let an existing HTTPS proxy
terminate TLS:

```bash
./scripts/docker-install.sh --mode proxy --domain hrt.example.com --proxy caddy
```

The script sets `PUBLIC_APP_ORIGIN` and `TRUSTED_IP_SOURCE` and prints a Caddy,
nginx, Cloudflare, or Tailscale snippet. It does not edit your proxy config.

> **Upgrading from the old name:** the Compose project, service, container, and
> local image are now `transgender-hrt-tracker`. Stop the former stack with its
> actual Compose project (`docker compose -p oyama-hrt down` for the old default,
> or the directory-named project if you used plain `docker compose up`), or stop
> a `docker run` container with `docker stop hrt-tracker`; keep `./data`, then
> start the new stack from this checkout. Do not delete `./data`.
> `scripts/docker-install.sh` detects the old `hrt-tracker` container and any
> running container mounting this checkout's `./data`, then stops with the
> matching stop command instead of taking over the old stack; it runs this check
> before port preflight. `scripts/Dependency-Detection.sh` warns about them. See
> [Migration](Migration).

For a trusted LAN without TLS, use `--mode lan --port 18787`; never expose that
port directly to the internet.

The manual path is still supported:

```bash
cp docker/env.example .env
# Put the output of this command into JWT_SECRET in .env:
openssl rand -base64 48
mkdir -p ./data
sudo chown 1000:1000 ./data
docker compose up -d --build
```

Open <http://localhost:8787>. The first build takes a few minutes. The port is
published on `127.0.0.1` only by default.

To stop without deleting data, run `docker compose down`.

## Settings

The entrypoint turns `.env` into a private `.dev.vars` file (mode 600) for the
Worker. Secrets are not passed as command-line arguments. A value containing
both a single quote and a backtick makes the container exit, because the file
format cannot represent it.

### Core

| Setting                            | Required | Meaning                                                                                                                                                                                                                                                                               |
| ---------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `JWT_SECRET`                       | Yes      | Signs sign-in tokens. At least 32 characters, at least 8 distinct characters, and none of the words `secret`, `fallback-secret`, `fallback_secret`, `test-secret`, `dev-secret`, `default`, `password`, `123456`, or `changeme` in any case. Generate with `openssl rand -base64 48`. |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD` | No       | Built-in administrator. Set both or neither. The username is compared case-insensitively and is reserved even if the password is empty.                                                                                                                                               |
| `PUBLIC_APP_ORIGIN`                | No       | Public origin for share links and passkey sign-in, for example `https://hrt.example.com`.                                                                                                                                                                                             |
| `TRUSTED_IP_SOURCE`                | No       | `none` (default), `cf`, or `x-forwarded-for`. Controls where per-address rate limits read the client address. Only set `cf` behind Cloudflare or `x-forwarded-for` behind exactly one trusted proxy; both headers are client-controlled otherwise.                                    |
| `HRT_BIND_HOST`                    | No       | Host address Compose publishes on. Default `127.0.0.1`; use `0.0.0.0` only for a trusted LAN without TLS.                                                                                                                                                                             |
| `HRT_PORT`                         | No       | Host port Compose publishes. Default `8787`; the container still listens on `PORT=8787` internally.                                                                                                                                                                                   |
| `ENVIRONMENT`                      | No       | Only `development` makes a 500 response include the error text. The container leaves it unset, so it behaves as production.                                                                                                                                                           |

Changing `JWT_SECRET` invalidates every existing session; there is no
previous-secret fallback.

### Optional: `hrt://` and F2F

| Setting                                 | Default                 | Meaning                                                                                                                                                                     |
| --------------------------------------- | ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `HRT_RAW_ENABLED`                       | off                     | `1` starts the raw TLS server and enables `hrt://` pairing in the web app. Requires a service token and certificate/key. Cloudflare deployments cannot use this.            |
| `HRT_SERVICE_TOKEN`                     | none                    | At least 16 characters; shared by the Worker and raw server via the `x-hrt-service` header. In Docker, use `HRT_SERVICE_TOKEN_FILE` instead.                                |
| `HRT_SERVICE_TOKEN_FILE`                | none                    | Path to the token file. Required when `HRT_RAW_ENABLED=1` or `HRT_F2F_ESCROW=1`. The entrypoint requires mode 600 exactly (mode 400 is refused) and at least 16 characters. |
| `HRT_IP_KEY`, `HRT_IP_KEY_FILE`         | generated               | Base64 of 32 bytes; encrypts addresses stored with pairing requests. Docker creates `/data/hrt/ip-key` once if neither is supplied.                                         |
| `HRT_RAW_PORT`                          | `9443`                  | Raw TLS port inside the container.                                                                                                                                          |
| `HRT_RAW_CERT`, `HRT_RAW_KEY`           | none                    | PEM certificate and key for the raw server. The key must be mode 600. Docker does not create them.                                                                          |
| `HRT_WEB_ORIGIN`                        | `http://127.0.0.1:8787` | Where the raw server reaches the web app. Set it if you change `PORT`.                                                                                                      |
| `HRT_RAW_MAX_CONNECTIONS`               | `8`                     | Concurrent raw connections.                                                                                                                                                 |
| `HRT_PAIR_STARTS_PER_MINUTE`            | `10`                    | Per-client-IP limit on raw `pair.start` frames. Pairing is unauthenticated on the wire, so this bounds state exhaustion.                                                    |
| `HRT_F2F_ESCROW`                        | off                     | `1` reserves one escrow key for each new F2F cohort from the operator's pool.                                                                                               |
| `HRT_ESCROW_KEY`, `HRT_ESCROW_KEY_FILE` | generated               | Base64 of 32 bytes; wraps stored escrow private keys. Back it up. Docker creates `/data/hrt/escrow-key` once if neither is supplied.                                        |

### Optional: dose reminders

| Setting                                 | Default     | Meaning                                                                                                                                                                                                                                                                                                                                  |
| --------------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `REMINDERS_ENABLED`                     | off         | `1` offers dose reminders on the Plan page and runs the sender every 5 minutes. The container contacts the push service of each browser that switches them on.                                                                                                                                                                           |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | generated   | The server's Web Push key pair. Docker creates `/data/reminders/vapid-keys` once if neither is supplied. Set both, from the same run of `npm run reminders:keys`, or neither: the container does not start with one alone or with two that are not a pair. A new pair stops every device's reminders until the app is next opened there. |
| `VAPID_SUBJECT`                         | placeholder | A `mailto:` or `https:` address push services can reach the operator at. Every push carries it; the placeholder names no one.                                                                                                                                                                                                            |

### Container-only

| Setting            | Default            | Meaning                                                                                                                                                              |
| ------------------ | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PORT`             | `8787`             | Port Wrangler listens on inside the container. The health check follows it.                                                                                          |
| `PERSIST_DIR`      | `/data`            | Database, avatar store, and generated keys.                                                                                                                          |
| `D1_DATABASE_NAME` | `hrt-tracker-prod` | Database the migrations are applied to. Matches `wrangler.toml`.                                                                                                     |
| `BIND_HOST`        | `0.0.0.0`          | Address Wrangler binds inside the container. Use `127.0.0.1` only with `--network host` or a shared network namespace; otherwise the published port cannot reach it. |

## What happens at startup

1. Checks `JWT_SECRET` length and distinct characters. Exits on failure.
2. Runs `docker/reconcile.mjs`, then applies pending D1 migrations to
   `/data` with `wrangler d1 migrations apply hrt-tracker-prod --local`.
   Both are idempotent.
3. If raw or escrow features are enabled, checks the service-token file and
   loads or creates the IP/escrow keys.
4. Writes `.dev.vars` and starts `wrangler dev` with
   `X_LOCAL_EXPLORER=false` and `X_LOCAL_OBSERVABILITY=false`.
5. With `HRT_RAW_ENABLED=1`, also starts `node ./hrt-server/server.mjs`. If
   either process exits, the container stops with status 1.

## Data, backups, and updates

All application data is under `/data`:

- the local database and avatar store;
- `hrt/ip-key` and `hrt/escrow-key` when those features are enabled.

The container runs as uid 1000, so `./data` must be writable by uid 1000:
`sudo chown 1000:1000 ./data`.

- **Back up**: stop the container first, then copy `./data`. The folder holds
  accounts and sessions even though backups and share payloads are encrypted.
- **Update**: check out the new release tag
  (`git fetch --tags && git checkout <tag>`), then run `./scripts/docker-install.sh`
  (or `docker compose up -d --build`). Pending migrations run at startup and
  `./data` is kept.
- **Change `.env`**: `docker compose up -d --force-recreate`.
  `docker compose restart` keeps the old environment. `scripts/docker-install.sh`
  force-recreates automatically when it changes a setting.
- **Port conflict**: change only the host side with `--port 18787` or
  `HRT_PORT=18787`; the internal container port stays 8787.

## Health check

The image requests `/api/transparency` on `127.0.0.1:$PORT` every 30 seconds
(5-second timeout, 20-second start period, 3 retries). The route is public and
returns aggregate counts. A rejected `JWT_SECRET` makes every route, including
this one, answer 503, so the container becomes `unhealthy`. Check
`docker compose ps`.

## Reverse proxy and HTTPS

Compose publishes the port on loopback, so a reverse proxy on the same host is
the normal setup. `./scripts/docker-install.sh --mode proxy --domain ... --proxy ...`
sets the matching `PUBLIC_APP_ORIGIN` and `TRUSTED_IP_SOURCE` values and prints
a starting-point snippet; finish and reload the proxy yourself.

- **Caddy**: the generated proxy mode sets `TRUSTED_IP_SOURCE=x-forwarded-for`;
  let Caddy append to `X-Forwarded-For`. If you instead choose `cf`, add
  `header_up CF-Connecting-IP {remote_host}` inside `reverse_proxy`.
- **nginx**: use 1.30.6+ or 1.31.7+ (the 2026-10-14 security release); the
  generated snippet appends `X-Forwarded-For`. If you instead choose `cf`, add
  `proxy_set_header CF-Connecting-IP $remote_addr;` in the proxying `location`.
- Keep the default `none` when no trusted edge/proxy sits in front, for
  example on a Tor/I2P mirror. A client can send either header itself, so
  enabling one of the header sources without the matching proxy lets it choose
  its own rate-limit bucket.

Passkey sign-in accepts the request's own origin, `https://<host>` when the
Worker is reached over plain http through a TLS proxy, or
`PUBLIC_APP_ORIGIN`. Set `PUBLIC_APP_ORIGIN` if the proxy does not pass the
browser's `Host` header through.

Plain http works on a LAN and encrypted backups/shares remain encrypted, but
browsers withhold installation, offline use, and passkeys until the page is
served over https or from localhost. Do not expose the container directly to
the internet.

### Post-quantum transport note

When the proxy supports it, enable a hybrid TLS 1.3 key-exchange group such
as `X25519MLKEM768`. That protects the key exchange against
harvest-now-decrypt-later; the certificate chain is still classical. The
`hrt://` listener's TLS stack is separate and currently classical at the
transport layer — its 1.6 post-quantum work is an ML-DSA-65 signature above
TLS, not a PQ TLS claim. On a Tor/I2P mirror, keep `TRUSTED_IP_SOURCE=none`,
do not force an HTTPS redirect, and remember that onion/I2P transport itself
is not post-quantum. The health payloads remain AES-256-GCM. See
[`docs/hrt-protocol/PQ_MIGRATION.md`](../docs/hrt-protocol/PQ_MIGRATION.md).

## Optional: `hrt://` transport

`hrt-server` is a raw TLS 1.3 listener (ALPN `hrt/1`) that lets `hrt-tool` sign
in with an `hrt://` address. It is disabled by default and unavailable on
Cloudflare Workers. It stores no health data and forwards only an allowlist of
requests to the loopback web app. See `hrt-server/README.md` for the protocol.

1. Create the certificate, key, and token under `./data/hrt/`:

   ```sh
   install -d -m 700 ./data/hrt
   openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes \
     -keyout ./data/hrt/server-key.pem -out ./data/hrt/server-cert.pem \
     -days 365 -subj "/CN=hrt.example.com"
   openssl rand -base64 48 > ./data/hrt/service-token
   chmod 600 ./data/hrt/server-key.pem ./data/hrt/service-token
   sudo chown -R 1000:1000 ./data/hrt
   ```

2. Add to `.env`:

   ```sh
   HRT_RAW_ENABLED=1
   HRT_SERVICE_TOKEN_FILE=/data/hrt/service-token
   HRT_RAW_CERT=/data/hrt/server-cert.pem
   HRT_RAW_KEY=/data/hrt/server-key.pem
   ```

3. Publish the raw port to the clients that need it. Compose publishes only
   `127.0.0.1:8787`; add a mapping such as `"9443:9443"` and expose it only on
   the intended interface.

4. Recreate the container and check the capability route:

   ```sh
   docker compose up -d --force-recreate
   curl -s http://127.0.0.1:8787/api/hrt/capability
   ```

   It answers `{"supported":true}` when pairing is on. If the raw server cannot
   start, it prints `hrt-raw-server: <reason>` and the container stops.

Clients use `hrt://HOST[:PORT]` (port defaults to 9443) and confirm the server
public key on first contact. `hrt-tool` pins the key.

## Optional: F2F escrow

Escrow is opt-in. Generate a cohort OpenPGP key pair offline and load it through
the service-token endpoints. The server stores the public key and an AES-GCM
envelope of the private key under `HRT_ESCROW_KEY`. No API returns the private
key, and no recovery endpoint exists.

- Set `HRT_F2F_ESCROW=1` and provide `HRT_SERVICE_TOKEN_FILE`. Docker creates
  `/data/hrt/escrow-key` unless you supply `HRT_ESCROW_KEY`/`HRT_ESCROW_KEY_FILE`.
  Back it up.
- Provision with `POST /api/tool/v1/f2f/escrow/keys`; inspect with
  `GET /api/tool/v1/f2f/escrow/status`. Both require
  `x-hrt-service: <service token>` and do not accept a web session.
- Only new cohorts reserve a key. With an empty pool, membership fails with
  `ESCROW_UNAVAILABLE`.
- A cohort has 100 seats. The housekeeping run retires a cohort after 180 days
  without key or keyring activity; see the note about cron in Docker below.

The operator workflow with `gpg` and `curl` is in
`docs/hrt-protocol/F2F_SERVICE.md`.

## Published images

`docker-publish.yml` builds the image for pull requests to `main`, and
publishes `linux/amd64` and `linux/arm64` images to
`ghcr.io/<owner>/<repository>` on pushes to `main`, version tags, and manual
runs. The package is private for now, so pulling it without access fails; build
from source as above.

The runtime image copies the Worker's source files by an explicit list in the
Dockerfile. A fork that adds a module imported by the Worker must add it to that
list.

## Known limits

- **Scheduled cleanup does not run in the container.** The entrypoint starts
  `wrangler dev`, which does not fire cron triggers, and nothing calls the
  housekeeping handler. Session and share expiry are also checked when the
  records are used, so this is a cleanup gap, not an access bypass. Trigger the
  handler yourself if you need the sweep.
- **Reminder rows need the sender to be removed.** The entrypoint runs the
  reminder sender only while `REMINDERS_ENABLED=1`. After you switch it off
  again, the rows already in the table `reminder_devices` stay until reminders
  are switched off in the app on that device, or until you delete the rows
  yourself.
- **Rate limiting.** If a rate-limit binding is missing, the Worker logs once
  and uses a per-isolate in-memory limiter; if `binding.limit()` throws, the
  request is denied. Whether Wrangler's local runtime enforces the
  `[[ratelimits]]` bindings was not verified here, so add connection limits at
  your proxy as well.
- **Two different `JWT_SECRET` checks.** The entrypoint checks length and
  distinct characters; the Worker also rejects the listed words. A long value
  containing one of those words passes the entrypoint and then gets 503s.
- **No `hrt://` on Cloudflare.** The raw listener needs a TLS socket and is
  Docker-only.
- The Docker and Cloudflare deployment paths were read from the repository and
  not deployed while writing this page. Commands are the ones in the README and
  entrypoint at version 1.6.0.
