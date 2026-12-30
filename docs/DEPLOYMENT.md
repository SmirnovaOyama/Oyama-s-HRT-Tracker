# Deployment

This page is the short, current deployment guide for **Oyama's HRT Tracker**. It covers the recommended Docker path first, then points to the other hosting options. For the full operator reference (hardening, VPS-native service, settings, and proxy examples), see the wiki pages in [`wiki/`](../wiki/Deployment.md).

English | [简体中文](./DEPLOYMENT.zh-CN.md)

## Requirements

- **Docker path:** Git, Docker Engine, and the Docker Compose v2 plugin. Docker is **not** installed by the scripts, and Node.js is **not** needed on the host.
- **Cloudflare path:** Node.js 22.23.4+, npm, and your own Cloudflare account with D1 and R2 enabled.
- **Desktop app builds:** see [PACKAGING.md](./PACKAGING.md).

## Docker quick start

Run everything from the repository root:

```bash
git clone https://github.com/SmirnovaOyama/Oyama-s-HRT-Tracker.git
cd Oyama-s-HRT-Tracker

./install.sh --check     # read-only dependency preflight
./install.sh             # asks: loopback, public domain, or LAN
```

`./install.sh` is the root entry point; it forwards to `scripts/docker-install.sh`. Before writing `.env`, preparing `./data`, or starting a container, it runs the read-only checker `scripts/Dependency-Detection.sh` with `--docker`. The checker verifies the app version and release tag, Docker Engine, Compose v2, the Docker daemon, `.env`, `./data`, and the requested port. An app version older than 1.5.2 fails the check, and a checkout that is not a release tag gets a warning. If anything required is missing, the install stops before changing any files.

Useful forms:

```bash
./install.sh --check --json                  # machine-readable preflight
./install.sh --yes                           # unattended loopback deploy
./install.sh --dry-run --yes                 # preview without writing files
./install.sh --mode proxy --domain hrt.example.com --proxy caddy --yes
./install.sh --mode lan --port 18787 --yes   # trusted LAN only, no TLS
```

### What the installer does

- Creates `.env` from `docker/env.example` with a generated `JWT_SECRET` (mode 600). It never prints the secret and never rotates an existing weak secret.
- Prepares `./data` for uid 1000 (where the container stores its local D1 database and R2-compatible files).
- Sets `HRT_BIND_HOST`, `HRT_PORT`, `PUBLIC_APP_ORIGIN`, and `TRUSTED_IP_SOURCE` for the selected mode.
- Starts `docker compose -p oyama-hrt up -d --build` and waits for `http://127.0.0.1:<port>/api/transparency`.
- Stops with a clear message if an older `hrt-tracker` container or another container mounting this `./data` is still running. Stop the old stack first and keep `./data`.

### Access modes

| Mode                 | Default address                     | Notes                                                                                                                                  |
| -------------------- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `loopback` (default) | `http://127.0.0.1:8787`             | Only this machine can connect.                                                                                                         |
| `proxy`              | Loopback + your HTTPS reverse proxy | Requires `--domain` and `--proxy caddy\|nginx\|cloudflare\|tailscale`. The script prints a proxy snippet; it does not edit your proxy. |
| `lan`                | `http://0.0.0.0:8787`               | No TLS. Use only on a trusted network; never expose it directly to the internet.                                                       |

See [wiki/Deployment-Docker.md](../wiki/Deployment-Docker.md) for settings (`REMINDERS_ENABLED`, `ADMIN_USERNAME`, `TRUSTED_IP_SOURCE`, `hrt://`, F2F escrow), backups, and updates.

## Manual Docker path

If you prefer to run Compose yourself:

```bash
cp docker/env.example .env
# Put the output of `openssl rand -base64 48` into JWT_SECRET in .env
mkdir -p ./data
sudo chown 1000:1000 ./data
docker compose up -d --build
```

Then open <http://localhost:8787>. The default Compose binding is `127.0.0.1:8787`. Keep it on loopback unless a reverse proxy sits in front.

Update later with:

```bash
git pull
docker compose up -d --build
```

Your data in `./data` is preserved. To stop the app without deleting data, run `docker compose down`.

## Public and anonymity-network deployment guides

Dedicated bilingual guides cover each exposure mode in detail:

- **Clearnet (public HTTPS domain):** [DEPLOYMENT-CLEARNET.md](./DEPLOYMENT-CLEARNET.md) ([简体中文](./DEPLOYMENT-CLEARNET.zh-CN.md)) — DNS, firewall, Caddy/nginx/Cloudflare Tunnel, TLS, verification, backups, and troubleshooting.
- **VPS public service (detailed):** [DEPLOYMENT-VPS.md](./DEPLOYMENT-VPS.md) ([简体中文](./DEPLOYMENT-VPS.zh-CN.md)) — VPS provisioning and SSH hardening, Docker deployment, full native Node/systemd path, raw `hrt://` and reminder timers, backups, updates, monitoring, and troubleshooting.
- **Tor onion mirror:** [DEPLOYMENT-TOR.md](./DEPLOYMENT-TOR.md) ([简体中文](./DEPLOYMENT-TOR.zh-CN.md)) — Tor hidden service, `.onion` origin settings, combined clearnet + onion header safety, backups, and updates.
- **I2P mirror:** [DEPLOYMENT-I2P.md](./DEPLOYMENT-I2P.md) ([简体中文](./DEPLOYMENT-I2P.zh-CN.md)) — i2pd and Java I2P tunnels, `.b32.i2p` origin settings, Host header handling, combined clearnet + I2P safety, backups, and updates.

## Other deployment paths

- **Cloudflare Workers:** fork the repository, replace the D1/R2 IDs in `wrangler.toml`, create your resources, run migrations, deploy with Wrangler, and set the secrets. See [README.md](../README.md#cloudflare) and [wiki/Deployment-Cloudflare.md](../wiki/Deployment-Cloudflare.md).
- **VPS-native Node service:** Node 22.23.4+, npm, systemd, and Caddy/nginx. See the detailed [DEPLOYMENT-VPS.md](./DEPLOYMENT-VPS.md) and [wiki/Deployment-VPS.md](../wiki/Deployment-VPS.md).
- **Local development / loopback personal instance:** [wiki/Deployment-Local.md](../wiki/Deployment-Local.md) and [wiki/Local-Tool.md](../wiki/Local-Tool.md).
- **Desktop installers:** macOS DMG, Windows MSI/NSIS EXE, Linux AppImage/deb/rpm, and Android APK notes are in [PACKAGING.md](./PACKAGING.md) (personal macOS build: `./package-macos.sh`).

## Security reminders

- Serve public deployments over HTTPS through a TLS-terminating proxy.
- Set `TRUSTED_IP_SOURCE` (`cf` behind Cloudflare, `x-forwarded-for` behind one trusted proxy, or leave `none`) to match your actual proxy.
- Back up `./data` (or D1 + R2) with the service stopped.
- Use a long random `JWT_SECRET`; changing it signs out every session.
- Read [wiki/Security.md](../wiki/Security.md) and [wiki/Deployment.md](../wiki/Deployment.md) before exposing an instance to the internet.
