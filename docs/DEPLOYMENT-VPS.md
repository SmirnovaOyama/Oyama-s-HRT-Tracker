# Deploying a public service on a VPS (detailed guide)

English | [简体中文](./DEPLOYMENT-VPS.zh-CN.md)

This is the detailed, step-by-step guide for running **Oyama's HRT Tracker** as a public service on a Linux VPS. It covers preparing the server, the recommended Docker deployment behind HTTPS, the advanced native Node/systemd deployment, firewall and TLS, operations, backups, updates, and troubleshooting.

- Short deployment overview: [DEPLOYMENT.md](./DEPLOYMENT.md)
- Public domain and reverse-proxy reference: [DEPLOYMENT-CLEARNET.md](./DEPLOYMENT-CLEARNET.md)
- Tor / I2P mirrors: [DEPLOYMENT-TOR.md](./DEPLOYMENT-TOR.md), [DEPLOYMENT-I2P.md](./DEPLOYMENT-I2P.md)

## 1. Choose a deployment path

| Path                                 | Best for                                                                | Process/data                                                     | Raw `hrt://` | Notes                                                                 |
| ------------------------------------ | ----------------------------------------------------------------------- | ---------------------------------------------------------------- | ------------ | --------------------------------------------------------------------- |
| **Docker Compose** (recommended)     | Most VPS operators                                                      | Container runs `wrangler dev` + local D1/R2 under `./data`       | Optional     | One-command `install.sh`, supported self-host path                    |
| **Native Node + systemd** (advanced) | No Docker runtime, existing systemd tooling, custom process supervision | `npx wrangler dev` as user `hrt`, data in `/var/lib/hrt-tracker` | Optional     | Manual updates and hardening                                          |
| **Cloudflare Workers**               | No server to maintain                                                   | Cloudflare D1 + R2                                               | No           | See [wiki/Deployment-Cloudflare.md](../wiki/Deployment-Cloudflare.md) |

Both VPS paths keep the app on `127.0.0.1:8787` and require a TLS reverse proxy (Caddy or nginx) on the public side. Never bind `0.0.0.0` or open `8787` to the internet. If you only need Tor/I2P access and no public IP, use the Tor/I2P guides instead.

## 2. Choose and prepare the VPS

### Minimum sizing

- 1–2 vCPU, 2 GiB RAM recommended. Building the app and Docker image can be memory-heavy; with 1 GiB RAM, add at least 2 GiB swap.
- 10 GiB free disk or more. `./data` holds local D1/R2 state, uploaded avatars, generated keys, and old Docker images accumulate over updates.
- Debian 12 or Ubuntu 24.04 LTS (or a current supported distribution). The commands below use Debian/Ubuntu syntax; adapt package names for Fedora/RHEL/Arch.
- Public IPv4 and optionally IPv6; a domain or subdomain you control (for example `hrt.example.com`).
- Accurate system clock (`timedatectl`).

### Initial login and non-root user

Log in as root or the provider's default user via SSH key. Create a sudo user if the provider did not:

```bash
adduser deploy
usermod -aG sudo deploy
```

Copy your SSH public key into `/home/deploy/.ssh/authorized_keys` (owner `deploy`, mode `600` for the file and `700` for `.ssh`). Test logging in as `deploy` in a second terminal **before** closing the current session.

Harden SSH in `/etc/ssh/sshd_config.d/99-hardening.conf`:

```sshconfig
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
```

Check and reload:

```bash
sudo sshd -t
sudo systemctl reload ssh
```

Apply OS updates and install basic tools:

```bash
sudo apt-get update
sudo apt-get upgrade -y
sudo apt-get install -y ca-certificates curl git openssl ufw
sudo timedatectl set-ntp true
```

Optionally enable unattended security upgrades (`unattended-upgrades`) and `fail2ban`, and configure your provider's console/key recovery method in case of lockout.

### Host firewall

Allow only SSH and public web ports:

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status verbose
```

If you changed the SSH port, allow that port instead of `22`. Configure the VPS provider's external firewall/security group with the same rules. Do not allow `8787` or `9443` unless you deliberately publish raw `hrt://` to selected clients later.

Note: Docker-published ports can bypass UFW. That is why this guide publishes the app only on `127.0.0.1:8787` and checks `ss -lntp` afterwards. Never set `HRT_BIND_HOST=0.0.0.0`.

### DNS

Create an `A` record (and `AAAA` if you use IPv6) for `hrt.example.com` pointing at the VPS. Start with DNS-only while Caddy/nginx obtains a certificate; enable Cloudflare proxy later if desired and follow [DEPLOYMENT-CLEARNET.md](./DEPLOYMENT-CLEARNET.md#option-c-cloudflare-tunnel-no-inbound-web-ports).

## 3. Docker deployment (recommended)

### 3.1 Install Docker Engine and Compose v2

The repository scripts do **not** install Docker. Install Docker Engine and the Compose v2 plugin from Docker's official documentation; a Debian/Ubuntu example:

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl git
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg \
  -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] \
https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" |
  sudo tee /etc/apt/sources.list.d/docker.list >/dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io \
  docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker
docker --version
docker compose version
```

On Debian replace `linux/ubuntu` with `linux/debian`; on Fedora/RHEL use Docker's Fedora/RHEL repository. Verify both `docker` and `docker compose` work before continuing.

### 3.2 Clone, preflight, and deploy

```bash
git clone https://github.com/SmirnovaOyama/Oyama-s-HRT-Tracker.git
cd Oyama-s-HRT-Tracker

./install.sh --check
./install.sh --mode proxy --domain hrt.example.com --proxy caddy --yes
```

Replace the domain and select `--proxy caddy` or `--proxy nginx` to match the TLS proxy you will configure. For Cloudflare use `--proxy cloudflare`; for Tailscale use `--proxy tailscale` (see [DEPLOYMENT-CLEARNET.md](./DEPLOYMENT-CLEARNET.md#option-c-cloudflare-tunnel-no-inbound-web-ports)).

The preflight (`scripts/Dependency-Detection.sh --docker`) checks Docker, Compose v2, the daemon, app version/release-tag warning, `.env`, `./data`, and ports. It is read-only and runs again inside `./install.sh` before any writes or container start. A failed required check stops the installation without changing files.

The proxy-mode install:

- Creates `.env` (mode 600) with a generated `JWT_SECRET`; never prints it and never rotates a weak existing secret.
- Prepares `./data` owned by uid 1000.
- Writes `HRT_BIND_HOST=127.0.0.1`, `HRT_PORT=8787`, `PUBLIC_APP_ORIGIN=https://hrt.example.com`, `TRUSTED_IP_SOURCE=x-forwarded-for`.
- Builds and starts `docker compose -p oyama-hrt up -d --build` and waits for `http://127.0.0.1:8787/api/transparency`.
- Prints a reverse-proxy snippet; it does not edit Caddy/nginx for you.

### 3.3 Configure Caddy (or nginx)

Install Caddy from the official packages or your distribution's package, then edit `/etc/caddy/Caddyfile`:

```caddyfile
hrt.example.com {
    @wrangler_admin path /cdn-cgi/*
    respond @wrangler_admin 404

    reverse_proxy 127.0.0.1:8787
}
```

Validate and reload:

```bash
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl enable --now caddy
sudo systemctl reload caddy
sudo journalctl -u caddy -n 50 --no-pager
```

Caddy obtains and renews TLS automatically, sets/overwrites `X-Forwarded-For`, and blocks Wrangler's `/cdn-cgi/*` admin paths. If you use nginx instead, install a patched version (`1.30.6+` or `1.31.7+`), block `location /cdn-cgi/`, overwrite `X-Forwarded-For` with `$remote_addr` (do not append client-supplied values), and see the full nginx example in [DEPLOYMENT-CLEARNET.md](./DEPLOYMENT-CLEARNET.md#option-b-nginx).

Verify:

```bash
docker compose -p oyama-hrt ps
curl -fsS http://127.0.0.1:8787/api/transparency
curl -fsS https://hrt.example.com/api/transparency
ss -lntp | grep 8787
```

`ss` must show `127.0.0.1:8787` only. The container has `restart: unless-stopped` in `compose.yaml`; enabling the Docker service (`systemctl enable docker`) keeps it coming back after reboot.

### 3.4 Docker settings and operations

- `.env` location: repository root; mode 600. Edit optional settings (`ADMIN_USERNAME`/`ADMIN_PASSWORD`, `REMINDERS_ENABLED`, `VAPID_*`, raw `hrt://`, F2F escrow) and apply with `docker compose up -d --force-recreate`. `docker compose restart` does not reload `.env`.
- Logs: `docker compose -p oyama-hrt logs -f` (secrets are not printed).
- Stop without deleting data: `docker compose -p oyama-hrt down`.
- Health route: `GET /api/transparency` returns public aggregate counts and is used by the container health check.
- Reminders: `REMINDERS_ENABLED=1` starts the 5-minute reminder sender inside the container and creates VAPID keys under `data/reminders/` on first start. Back up `./data` with the container stopped. Leaving reminders off keeps that surface disabled.
- Raw `hrt://`: optional; see [wiki/Deployment-Docker.md](../wiki/Deployment-Docker.md#optional-hrt-transport). Expose port `9443` directly only for clients that need it, never through the HTTPS web proxy.
- Scheduled six-hour cleanup does not run inside the Docker container (only on Cloudflare); expiry is checked lazily on access. Do not treat this as an authorization boundary.

## 4. Native Node + systemd deployment (advanced)

Use this path only if you do not want Docker and can maintain the service yourself. It runs Wrangler's local workerd runtime under systemd with local D1/R2 persistence.

### 4.1 Requirements and preflight

- Linux with systemd.
- Node.js **22.23.4+** and npm (the October 2026 security baseline; older Node 22 patches fail the preflight).
- Build toolchain for native modules (`build-essential`, Python 3, make/g++ on Debian/Ubuntu; equivalent on other distros), Git, OpenSSL, curl.
- Caddy or patched nginx (`1.30.6+` or `1.31.7+`).
- Dedicated system user `hrt` and data directory `/var/lib/hrt-tracker`.

Clone and run the read-only VPS preflight before installing anything:

```bash
cd /opt/hrt-tracker
./scripts/Dependency-Detection.sh --vps
```

It checks Linux, systemd, architecture, Node/npm versions, Git, build toolchain, OpenSSL, curl, disk/memory, port, `/opt`, data directory, `.dev.vars`, and Caddy or patched nginx. It never uses `sudo` and never writes files; `--json` is available for automation.

### 4.2 Install the app as user `hrt`

```bash
sudo useradd --system --home /opt/hrt-tracker --shell /usr/sbin/nologin hrt
sudo mkdir -p /opt/hrt-tracker /var/lib/hrt-tracker
sudo chown hrt:hrt /opt/hrt-tracker /var/lib/hrt-tracker

sudo -u hrt git clone --depth 1 \
  https://github.com/SmirnovaOyama/Oyama-s-HRT-Tracker.git /opt/hrt-tracker
cd /opt/hrt-tracker
sudo -u hrt npm ci
sudo -u hrt npm run build
```

For production, pin a release tag once available (`sudo -u hrt git fetch --tags && sudo -u hrt git checkout <release-tag>`). Deploying untagged `main` is not a production version.

### 4.3 Configure `.dev.vars`

Wrangler reads `.dev.vars` as Worker bindings; plain shell environment variables are **not** bindings. Create `/opt/hrt-tracker/.dev.vars` as user `hrt`, mode `600`:

```bash
sudo -u hrt install -m 600 /dev/null /opt/hrt-tracker/.dev.vars
sudo -u hrt tee /opt/hrt-tracker/.dev.vars >/dev/null <<'EOF'
JWT_SECRET='replace-with-openssl-rand-base64-48'
# Optional built-in admin: set both or neither.
# ADMIN_USERNAME='admin'
# ADMIN_PASSWORD='a-unique-long-password'
TRUSTED_IP_SOURCE='x-forwarded-for'
PUBLIC_APP_ORIGIN='https://hrt.example.com'
ENVIRONMENT='production'
EOF
```

Generate `JWT_SECRET` with `openssl rand -base64 48` and substitute it carefully. The Worker rejects weak/well-known values with HTTP 503. Keep `.dev.vars` mode 600 and never commit it.

Optional reminders in native mode need a Web Push key pair in `.dev.vars` and a timer (see below). Generate a pair **once** with `npm run reminders:keys` (run only once; every run creates a new pair and invalidates existing device subscriptions) and add:

```dotenv
VAPID_PUBLIC_KEY='...'
VAPID_PRIVATE_KEY='...'
# Optional mailto: or https: contact sent with pushes
VAPID_SUBJECT='mailto:admin@example.com'
```

Optional raw `hrt://` is described in section 4.6.

### 4.4 Apply database migrations

```bash
cd /opt/hrt-tracker
sudo -u hrt node ./docker/reconcile.mjs hrt-tracker-prod \
  --local --persist-to /var/lib/hrt-tracker
sudo -u hrt ./node_modules/.bin/wrangler d1 migrations apply \
  hrt-tracker-prod --local --persist-to /var/lib/hrt-tracker
```

`reconcile.mjs` is idempotent and handles data directories created by older versions; the migration command applies all missing migrations. Run both again for every new release before starting the new code.

### 4.5 systemd service

Create `/etc/systemd/system/hrt-tracker.service`:

```ini
[Unit]
Description=Oyama's HRT Tracker (Wrangler local runtime)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=hrt
Group=hrt
WorkingDirectory=/opt/hrt-tracker
# `wrangler dev` otherwise serves an unauthenticated D1/R2 admin API.
Environment=X_LOCAL_EXPLORER=false
Environment=X_LOCAL_OBSERVABILITY=false
ExecStart=/usr/bin/npx wrangler dev --ip 127.0.0.1 --port 8787 \
  --persist-to /var/lib/hrt-tracker
Restart=on-failure
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/var/lib/hrt-tracker

[Install]
WantedBy=multi-user.target
```

Start, enable, and verify:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now hrt-tracker
sudo systemctl status hrt-tracker --no-pager
curl -fsS http://127.0.0.1:8787/api/transparency
journalctl -u hrt-tracker -n 100 --no-pager
```

The service listens only on loopback. Configure Caddy/nginx using the same TLS proxy configuration as in section 3.3 (block `/cdn-cgi/*`, overwrite `X-Forwarded-For`, and set `TRUSTED_IP_SOURCE=x-forwarded-for`). Verify only 22/80/443 are public.

### 4.6 Optional raw `hrt://` and reminder timer

**Raw `hrt://` (optional).** Create the certificate, key, token, and IP key under `/var/lib/hrt-tracker/hrt/`:

```bash
sudo -u hrt install -d -m 700 /var/lib/hrt-tracker/hrt
sudo -u hrt openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 \
  -nodes -keyout /var/lib/hrt-tracker/hrt/server-key.pem \
  -out /var/lib/hrt-tracker/hrt/server-cert.pem \
  -days 365 -subj "/CN=hrt.example.com"
sudo -u hrt sh -c 'openssl rand -base64 48 > /var/lib/hrt-tracker/hrt/service-token'
sudo -u hrt sh -c 'openssl rand -base64 32 > /var/lib/hrt-tracker/hrt/ip-key'
sudo -u hrt chmod 600 /var/lib/hrt-tracker/hrt/server-key.pem \
  /var/lib/hrt-tracker/hrt/service-token /var/lib/hrt-tracker/hrt/ip-key
```

Add to `.dev.vars`:

```dotenv
HRT_RAW_ENABLED='1'
HRT_SERVICE_TOKEN='paste-the-contents-of-service-token'
HRT_IP_KEY='paste-the-contents-of-ip-key'
```

Add a second systemd service `/etc/systemd/system/hrt-raw.service`:

```ini
[Unit]
Description=Oyama's HRT Tracker raw hrt/1 listener
After=hrt-tracker.service
Requires=hrt-tracker.service

[Service]
Type=simple
User=hrt
Group=hrt
WorkingDirectory=/opt/hrt-tracker
Environment=HRT_RAW_ENABLED=1
Environment=HRT_RAW_PORT=9443
Environment=HRT_RAW_CERT=/var/lib/hrt-tracker/hrt/server-cert.pem
Environment=HRT_RAW_KEY=/var/lib/hrt-tracker/hrt/server-key.pem
Environment=HRT_SERVICE_TOKEN_FILE=/var/lib/hrt-tracker/hrt/service-token
Environment=HRT_WEB_ORIGIN=http://127.0.0.1:8787
ExecStart=/usr/bin/node ./hrt-server/server.mjs
Restart=on-failure
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/var/lib/hrt-tracker

[Install]
WantedBy=multi-user.target
```

Restart the app, enable the raw service, and check the capability endpoint:

```bash
sudo systemctl restart hrt-tracker
sudo systemctl daemon-reload
sudo systemctl enable --now hrt-raw
curl -fsS http://127.0.0.1:8787/api/hrt/capability
```

It should answer `{"supported":true}`. The key and token files must be mode `600`; the raw server refuses otherwise. Expose port `9443` only to clients that need `hrt://` (firewall/security group), never through the HTTPS reverse proxy. `HRT_RAW_ENABLED` in the Worker `.dev.vars` and the token/IP key are required for pairing. See [hrt-server/README.md](../hrt-server/README.md) and [wiki/Deployment-Docker.md](../wiki/Deployment-Docker.md#optional-hrt-transport).

**Reminder timer (optional).** If you set the VAPID keys and want dose reminders, create a oneshot service and timer.

`/etc/systemd/system/hrt-tracker-reminders.service`:

```ini
[Unit]
Description=Send due HRT Tracker dose reminders

[Service]
Type=oneshot
ExecStart=/usr/bin/curl -fsS 'http://127.0.0.1:8787/cdn-cgi/local/scheduled?cron=*/5+*+*+*+*'
```

`/etc/systemd/system/hrt-tracker-reminders.timer`:

```ini
[Unit]
Description=Run HRT Tracker reminder sender every 5 minutes

[Timer]
OnCalendar=*:0/5
Persistent=true

[Install]
WantedBy=timers.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now hrt-tracker-reminders.timer
systemctl list-timers hrt-tracker-reminders.timer --no-pager
```

Check `journalctl -u hrt-tracker-reminders.service` after enabling. Without VAPID keys the endpoint is harmless and sends nothing.

## 5. Backups and restore

Back up **both configuration and data** while the service is stopped. The data directory contains accounts, sessions, encrypted backups/shares, avatars, and possibly generated VAPID/escrow keys; treat backups as sensitive medical-adjacent data.

### Docker backup

```bash
# Stop the container first
docker compose -p oyama-hrt down

# Archive .env and ./data (run from the repository root)
sudo tar -C "$(pwd)" -czf /var/backups/hrt-tracker-$(date +%F).tar.gz .env data

# Start again
docker compose -p oyama-hrt up -d
```

Copy the archive offsite and encrypt it (for example with `age` or `gpg`). Restrict permissions (`chmod 600`).

### Native backup

```bash
sudo systemctl stop hrt-tracker
sudo tar -czf /var/backups/hrt-tracker-$(date +%F).tar.gz \
  -C /opt/hrt-tracker .dev.vars \
  -C /var/lib/hrt-tracker .
sudo systemctl start hrt-tracker
```

Restrict ownership/modes on the backup and store it encrypted offsite. Also preserve any custom systemd unit edits and proxy config separately.

### Restore outline

1. Stop the service/container.
2. Move aside the current `./data` or `/var/lib/hrt-tracker` and the current config (`.env` or `.dev.vars`).
3. Extract the chosen backup into place; ensure `./data` is owned by uid `1000` (Docker) or `/var/lib/hrt-tracker` is owned by `hrt:hrt` (native).
4. Start the service and check `/api/transparency` plus `docker compose logs` or `journalctl -u hrt-tracker`.
5. Do not delete a data directory to "start clean" on a real instance.

Test a restore on a separate port or machine before relying on backups.

## 6. Updates and rollback

1. Read release notes and `docs/CHANGELOG.md`.
2. Back up data and configuration as above.
3. Fetch tags and check out the target release tag; do not merge untested `main` into production.
4. Docker: run `./install.sh --mode proxy --domain hrt.example.com --proxy caddy --yes` (or `docker compose up -d --build`) from the repository root. The container applies migrations on start and preserves `./data`.
5. Native: stop `hrt-tracker`, check out the tag, run `npm ci && npm run build` as `hrt`, run `reconcile.mjs` and `wrangler d1 migrations apply ... --persist-to /var/lib/hrt-tracker` again, then start and check logs.
6. Verify `/api/transparency` over loopback and HTTPS, and test sign-in with a non-admin account.

If a migration or start fails, stop, restore the backup and previous release tag, then investigate. Keep the failed data copy for diagnosis.

## 7. Monitoring and routine maintenance

- **Health:** `curl -fsS http://127.0.0.1:8787/api/transparency` and `curl -fsS https://hrt.example.com/api/transparency`; container health via `docker compose ps` or `systemctl status hrt-tracker`.
- **Logs:** `docker compose -p oyama-hrt logs --tail 200` or `journalctl -u hrt-tracker -n 200 --no-pager`; keep journald rotation configured.
- **Disk:** check `df -h`, Docker image usage (`docker system df`), and old images; prune unused images only after confirming you do not need rollback.
- **TLS renewal:** Caddy renews automatically; nginx/certbot usually installs a systemd timer. Test renewal with `sudo certbot renew --dry-run`.
- **OS and dependencies:** apply security updates for Docker, Caddy/nginx, Node, and the OS; watch release notes and dependency advisories.
- **Ports:** periodically verify `ss -lntp` shows 8787 loopback only and firewall exposes only 22/80/443 (plus 9443 only if raw enabled).
- **Access control:** keep `/opt/hrt-tracker/.dev.vars` and `.env` mode 600, restrict `./data`/`/var/lib/hrt-tracker` to the service user, and keep SSH key-only.

## 8. Security checklist

- [ ] `JWT_SECRET` generated with `openssl rand -base64 48`, mode 600 config only, never committed.
- [ ] `ADMIN_USERNAME` and `ADMIN_PASSWORD` set together or neither; unique password.
- [ ] Public HTTPS through Caddy/nginx/Cloudflare; app port loopback only.
- [ ] `TRUSTED_IP_SOURCE` matches the single trusted layer (`x-forwarded-for` behind Caddy/nginx, `cf` behind Cloudflare/Tunnel, `none` when none).
- [ ] Reverse proxy blocks `/cdn-cgi/*`; native systemd sets `X_LOCAL_EXPLORER=false` and `X_LOCAL_OBSERVABILITY=false`.
- [ ] `PUBLIC_APP_ORIGIN` is `https://hrt.example.com` when required for share links and passkeys.
- [ ] `ENVIRONMENT` is not `development`.
- [ ] Firewall allows only SSH/HTTP/HTTPS (and raw port only if intended).
- [ ] Data/config backed up with service stopped, encrypted, offsite, and restore tested.
- [ ] Release tag pinned; migrations applied; updates and OS security patches scheduled.
- [ ] If raw `hrt://` is enabled, cert/key/token/IP key are mode 600 and port 9443 is restricted.
- [ ] If F2F escrow is enabled, the escrow key is backed up; without it escrow keys are unrecoverable.
- [ ] nginx patched to 1.30.6+ or 1.31.7+ (October 2026 security release).

## Troubleshooting

| Symptom                                           | What to check                                                                                                                                                                                 |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Installation stops at preflight                   | Run `./install.sh --check` and read each `fail` item; install missing Docker/Compose, start the daemon, free the port, or fix `.env`/`./data` ownership. The checker never installs packages. |
| Build fails or is killed on small VPS             | Add swap (`fallocate`/`mkswap`/`swapon`), or use a larger plan; Docker build and native `npm ci`/`npm run build` are memory-hungry.                                                           |
| HTTPS certificate fails                           | DNS A/AAAA record points at host, ports 80/443 open in provider and host firewalls, no conflicting web server, DNS not proxied during HTTP-01.                                                |
| 502 Bad Gateway                                   | App container/service down or wrong loopback port. Check `docker compose ps` / `systemctl status hrt-tracker`, logs, and `curl http://127.0.0.1:8787/api/transparency`.                       |
| 503 on all routes including `/api/transparency`   | Invalid or missing `JWT_SECRET` (Docker `.env` or native `.dev.vars`). Generate a strong value and recreate/restart.                                                                          |
| `systemctl status hrt-tracker` shows restart loop | Check `journalctl -u hrt-tracker -e`; common causes are wrong Node path, missing `.dev.vars`, migration failure, or port conflict.                                                            |
| Native app starts but cannot write data           | `/var/lib/hrt-tracker` must be owned by `hrt:hrt` and listed in `ReadWritePaths`; verify service user and permissions.                                                                        |
| Login fails with 500 or missing tables            | Migrations were not applied or applied to the wrong persistence directory. Run `reconcile.mjs` and `wrangler d1 migrations apply ... --local --persist-to /var/lib/hrt-tracker`.              |
| Passkey registration fails                        | Confirm `PUBLIC_APP_ORIGIN` matches the browser URL, HTTPS certificate is trusted, and the proxy passes the expected Host. Password + TOTP fallback should still work.                        |
| Client IPs wrong or rate limits shared            | `TRUSTED_IP_SOURCE` does not match the proxy, or the proxy does not overwrite `X-Forwarded-For`/`CF-Connecting-IP`. Fix the proxy, then recreate/restart.                                     |
| Port 8787 reachable from internet                 | Check `.env` (`HRT_BIND_HOST`), `compose.yaml` port mapping, native `ExecStart` (`--ip 127.0.0.1`), and UFW/provider firewall; fix immediately.                                               |
| Docker container OOM / disk full                  | Add swap/disk, prune unused Docker images/build cache after confirming rollback needs, and check `journalctl -k` for OOM.                                                                     |
| Reminders not sent (native)                       | Confirm VAPID keys in `.dev.vars`, restart service, verify `systemctl list-timers hrt-tracker-reminders.timer` and `journalctl -u hrt-tracker-reminders.service`; test in a browser on HTTPS. |

## Related documentation

- [DEPLOYMENT.md](./DEPLOYMENT.md) — short overview
- [DEPLOYMENT-CLEARNET.md](./DEPLOYMENT-CLEARNET.md) — longer proxy, auth, and hardening reference
- [DEPLOYMENT-TOR.md](./DEPLOYMENT-TOR.md) — Tor onion mirror
- [DEPLOYMENT-I2P.md](./DEPLOYMENT-I2P.md) — I2P mirror
- [wiki/Deployment.md](../wiki/Deployment.md), [wiki/Deployment-Docker.md](../wiki/Deployment-Docker.md), [wiki/Deployment-VPS.md](../wiki/Deployment-VPS.md) — operator reference pages
- [wiki/Security.md](../wiki/Security.md) — hardening and vulnerability reporting
- [hrt-server/README.md](../hrt-server/README.md) — raw `hrt/1` listener details
