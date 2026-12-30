# Deployment

This page is for the person who has to keep an instance running. Pick one of
the three production paths, or use the local path for development.

> **Use the latest release, `v1.6.0` (2026-12-07), for production.** Do not
> deploy `main`; it may contain unreleased post-1.6.0 changes. `v1.6.0` includes
> the 1.6 security and data work (WebAuthn user verification, step-up for
> credential changes and deletion, encrypted-only share links, revocable admin
> sessions, the storage budget), the in-app HRT guide, local data recovery
> tools, and the post-quantum/Tor/I2P compatibility work. It carries forward the
> `v1.5.3` IP-source default: `TRUSTED_IP_SOURCE` defaults to `none`, so
> per-address limits share one bucket until you configure the proxy header. The
> Docker entrypoint writes `none` unless you opt in, Cloudflare keeps `cf`, and
> an unknown value fails closed. It also keeps the `v1.5.2` share decompression
> cap and Docker runtime hardening. The VPS-native unit in
> [Deployment-VPS](Deployment-VPS) sets the same switches and its proxy example
> blocks `/cdn-cgi/*`; apply those lines if your unit predates them.
> If you need a fix that is only on `main`, wait for the next release rather
> than deploying an untagged commit.

## Choose a path

| Path                                        | Runs on                                      | Data lives in                  | Best for                                             | Raw `hrt://`  |
| ------------------------------------------- | -------------------------------------------- | ------------------------------ | ---------------------------------------------------- | ------------- |
| [Cloudflare Workers](Deployment-Cloudflare) | Cloudflare's runtime                         | D1 + R2                        | No server to maintain, global HTTPS, a custom domain | No            |
| [Docker / Compose](Deployment-Docker)       | One container (`wrangler dev` + local D1/R2) | `./data`, mounted at `/data`   | A home server, a VPS, a LAN machine you control      | Yes, optional |
| [VPS, native Node](Deployment-VPS)          | Node 22 + `wrangler dev` under systemd       | A persist directory on the VPS | A VPS where you do not want Docker; advanced         | Yes, optional |
| [Local development](Deployment-Local)       | Vite + a local Worker                        | Local D1/R2                    | Working on the code, not production                  | No            |

Docker and VPS-native run the same Worker sources. The difference is packaging
and process supervision: Docker is the supported self-host path; VPS-native is
for operators who need a native service and accept the extra maintenance.

## Preflight and one-command Docker

The repository root helpers keep the first deploy short:

```bash
./install.sh --check     # read-only Docker preflight (forwards to Dependency-Detection.sh --docker)
./install.sh             # preflight, then asks: loopback, domain, or LAN
./scripts/Dependency-Detection.sh --vps     # read-only native-host checks
./scripts/Dependency-Detection.sh --json    # machine-readable result for automation
```

`./install.sh --check` is equivalent to `./scripts/Dependency-Detection.sh --docker`
and accepts the checker flags such as `--port N` and `--json`. The checker never
installs packages, uses sudo, or writes files. It reports `ok`, `warn`, and
`fail` items and exits non-zero when a required check fails. It also reads
`package.json`: an app version older than 1.5.2 is a failure, and a checkout
that is not a release tag gets a warning so a production host does not
accidentally deploy `main`. Use `--port N` when the host port is not 8787.

For Docker, `./install.sh` forwards to `scripts/docker-install.sh`, which runs the checker **before** writing `.env`,
generating `JWT_SECRET` without printing it, preparing `./data` for uid 1000,
starting `docker compose -p oyama-hrt up -d --build`, and waiting for
`/api/transparency`. It refuses to rotate an existing weak secret or take over a
container owned by another Compose project.

- `--mode loopback` (default) publishes `127.0.0.1:8787`.
- `--mode proxy --domain hrt.example.com --proxy caddy` keeps the app on
  loopback and sets `PUBLIC_APP_ORIGIN` and `TRUSTED_IP_SOURCE` for an existing
  HTTPS reverse proxy. The script prints a Caddy, nginx, Cloudflare, or
  Tailscale snippet; it does not edit proxy configuration.
- `--mode lan --port 18787` publishes `0.0.0.0:18787` without TLS. Use it only
  on a trusted network and never expose it to the internet.

Use `./install.sh --dry-run` to preview the plan, and `--yes` for an unattended
run with defaults. The script assumes Docker Engine and Compose v2 are already
installed and does not install Docker itself.

## Requirements

- **Cloudflare:** Node.js 22.23.4+ (the October 2026 security release), npm, a
  Cloudflare account, D1 and R2 enabled, and
  a domain if you do not want a `workers.dev` address.
- **Docker:** Git, Docker Engine, Docker Compose v2. The image is built from
  source; the published GHCR image is private for now. Run
  `./install.sh --check` first.
- **VPS native:** Node.js 22.23.4+, npm, a build toolchain for native modules, a
  reverse proxy (Caddy or nginx), and systemd. Run
  `./scripts/Dependency-Detection.sh --vps` first. Rust is only needed for the desktop
  app.
- **Local:** Node.js 22.23.4+ and npm; see [Deployment-Local](Deployment-Local).

## What the server stores

Accounts, sessions, encrypted backups, share payloads, avatars, and (when
enabled) F2F keyring material live on the server. Dose records, lab results,
weight, and the model run in the browser by default. Backups and share links
are encrypted before they leave the browser. The server still holds account and
session metadata, so protect the database and the host.

## Decide these first

1. **Address and HTTPS.** Serve a public deployment over HTTPS through a
   TLS-terminating reverse proxy (Caddy, nginx, or a Cloudflare custom domain).
   Browsers restrict installation, offline use, and passkey sign-in on plain
   HTTP other than localhost.
2. **Who can reach the port.** The Compose file publishes
   `${HRT_BIND_HOST:-127.0.0.1}:${HRT_PORT:-8787}`. Keep the default loopback
   binding and put a proxy in front. Never expose the app port directly to the
   internet; `--mode lan` is only for a trusted network.
3. **Client address source.** Per-address rate limits need the real client
   address. `TRUSTED_IP_SOURCE` defaults to `none`, which gives one shared
   bucket per endpoint. Set `cf` only behind Cloudflare, or `x-forwarded-for`
   only behind exactly one trusted proxy that appends the address. A proxy
   must overwrite `CF-Connecting-IP` or append to `X-Forwarded-For`; otherwise
   a client can choose its own address or every visitor shares one.
4. **`JWT_SECRET`.** Generate a long random value and keep it out of git.
   Changing it signs every session out. The Worker rejects weak or well-known
   values with a 503.
5. **Admin account.** `ADMIN_USERNAME` and `ADMIN_PASSWORD` are optional, but
   set both or neither. Setting only the username reserves the name without
   enabling administrator sign-in.
6. **Optional `hrt://` transport.** Only Docker and VPS-native can expose the
   raw TLS listener. Cloudflare Workers cannot accept a raw TLS connection.
7. **Optional F2F escrow.** Off by default. If you enable it, back up the escrow
   key; without it, stored escrow private keys cannot be recovered.

## Common pitfalls

| Pitfall                                  | What to do                                                                                                                                                                                                |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Building from `main`                     | Check out the release tag (`v1.6.0`); never deploy an untagged commit                                                                                                                                     |
| Copying the maintainer's `wrangler.toml` | Replace the D1 `database_id` and the R2 `bucket_name` with your own; delete the `[[previews.*]]` blocks                                                                                                   |
| Missing migrations                       | The container applies them on start; Cloudflare uses `npm run wrangler:migrate:remote`; VPS-native uses the local migration command with `--persist-to`                                                   |
| Exposing `8787`                          | Keep `HRT_BIND_HOST=127.0.0.1`; terminate TLS in a proxy. `--mode lan` is trusted-network only                                                                                                            |
| Port already in use                      | Use `--port 18787` (or set `HRT_PORT`); the container still listens on 8787 internally                                                                                                                    |
| Wrong client IP                          | Set `TRUSTED_IP_SOURCE` and make the proxy overwrite the header                                                                                                                                           |
| Data owned by root                       | `mkdir -p data && sudo chown 1000:1000 data`; `scripts/docker-install.sh` also tries a targeted fix; the container runs as uid 1000                                                                       |
| Expecting cron in Docker                 | The six-hour cleanup runs on Cloudflare; Docker and VPS-native do not run it. Docker runs the 5-minute reminder sender only with `REMINDERS_ENABLED=1`; VPS-native needs its own timer (see VPS pitfalls) |
| Expecting `hrt://` on Cloudflare         | Not possible; use the HTTPS API or a Docker/VPS deployment                                                                                                                                                |
| Changing `JWT_SECRET`                    | Every existing session is signed out; plan the rotation                                                                                                                                                   |
| Backing up only the database             | Back up the whole data directory, or D1 + R2, with the service stopped                                                                                                                                    |

## Hardening checklist

- [ ] `JWT_SECRET` generated with `openssl rand -base64 48`, stored as a secret,
      never committed.
- [ ] `ADMIN_PASSWORD` set only with `ADMIN_USERNAME`, with a unique password.
- [ ] HTTPS in front of the app; the app port bound to loopback.
- [ ] `TRUSTED_IP_SOURCE` matches the proxy, and the proxy overwrites the
      client-address header.
- [ ] `PUBLIC_APP_ORIGIN` set when the proxy changes the `Host` header.
- [ ] The deployment is pinned to the `v1.6.0` tag.
- [ ] If `hrt://` is enabled: certificate, key, and service token are mode 600,
      the raw port is published only where clients need it, and the service
      token is long and random.
- [ ] `./install.sh --check` passes (or every required issue is understood)
      before the first deploy.
- [ ] `./data` is owned by uid 1000, backed up with the container stopped, and
      readable only by the operator.
- [ ] The app is not exposed directly to the internet; a TLS proxy or a Tor/I2P
      daemon sits in front.
- [ ] `ENVIRONMENT` is not `development` on a public instance.
- [ ] Backups and exports are stored encrypted and treated as medical data.

See [Security](Security) for the reasoning and for vulnerability reporting.

## Updating

1. Read the release notes and `docs/CHANGELOG.md`.
2. Back up the data directory, or D1 and R2.
3. Check out the new release tag; do not merge `main`.
4. Rebuild and restart. For Docker, `./install.sh` is idempotent and
   handles the rebuild; it keeps `./data` and only recreates the container when
   `.env` changed. The container reconciles old volumes and applies migrations
   on start. Cloudflare and VPS-native need the migration command for the new
   release.
5. Verify `/api/transparency` returns 200 and log in with a non-admin account.

If a migration fails, stop and restore the backup. Do not delete the database to
"start clean" on a real instance.

## Public and anonymity-network guides

Bilingual step-by-step guides in the repository cover the common ways to expose a
server publicly:

- [Clearnet public HTTPS service](../docs/DEPLOYMENT-CLEARNET.md) ([简体中文](../docs/DEPLOYMENT-CLEARNET.zh-CN.md))
- [Detailed VPS deployment](../docs/DEPLOYMENT-VPS.md) ([简体中文](../docs/DEPLOYMENT-VPS.zh-CN.md))
- [Tor onion service](../docs/DEPLOYMENT-TOR.md) ([简体中文](../docs/DEPLOYMENT-TOR.zh-CN.md))
- [I2P server tunnel](../docs/DEPLOYMENT-I2P.md) ([简体中文](../docs/DEPLOYMENT-I2P.zh-CN.md))

## Related pages

- [Deployment-Cloudflare](Deployment-Cloudflare)
- [Deployment-Docker](Deployment-Docker)
- [Deployment-VPS](Deployment-VPS)
- [Deployment-Local](Deployment-Local)
- [Packaging](Packaging) — desktop and mobile builds
- [Local-Tool](Local-Tool) — loopback-only personal instance
- [Security](Security)
- [Dependencies](Dependencies)
