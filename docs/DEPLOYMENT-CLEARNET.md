# Deploying a public clearnet service (HTTPS)

English | [简体中文](./DEPLOYMENT-CLEARNET.zh-CN.md)

This guide exposes **Oyama's HRT Tracker** on the public internet ("clearnet") behind a domain name and HTTPS. The recommended shape is a Linux VPS running the Docker deployment on loopback, with Caddy or nginx terminating TLS on ports 80/443. A Cloudflare Tunnel or Cloudflare proxy is also supported. For a lighter option with no server, see the Cloudflare Workers path in [wiki/Deployment-Cloudflare.md](../wiki/Deployment-Cloudflare.md).

- For the short deployment overview, see [DEPLOYMENT.md](./DEPLOYMENT.md).
- For full VPS hardening, native Node/systemd deployment, and backups, see [DEPLOYMENT-VPS.md](./DEPLOYMENT-VPS.md).
- For Tor and I2P mirrors, see [DEPLOYMENT-TOR.md](./DEPLOYMENT-TOR.md) and [DEPLOYMENT-I2P.md](./DEPLOYMENT-I2P.md).

## Target architecture

```text
Internet client
   │  HTTPS :443  (plus :80 for ACME / redirect)
   ▼
Caddy / nginx / Cloudflare Tunnel / Cloudflare proxy
   │  HTTP 127.0.0.1:8787
   ▼
Docker container: hrt-tracker  (Worker API + local D1/R2 + web app)
```

- Only ports `22` (SSH), `80`, and `443` are reachable from the internet. Port `8787` stays on loopback.
- The reverse proxy overwrites or appends the client address header according to its type, and `TRUSTED_IP_SOURCE` in `.env` matches that single trusted layer.
- TLS is terminated at the proxy (Caddy or nginx) or at Cloudflare's edge. Do not expose the app directly with `--mode lan`.
- `./install.sh` performs the dependency preflight (`scripts/Dependency-Detection.sh --docker`) before creating `.env`, preparing `./data`, or starting anything. You can run the same check separately with `./install.sh --check`.

## Prerequisites

- A Linux VPS or host with a public IPv4 and/or IPv6 address (see [DEPLOYMENT-VPS.md](./DEPLOYMENT-VPS.md) for host setup and hardening).
- A domain or subdomain you control, for example `hrt.example.com`, with A and/or AAAA DNS records pointing at the host.
- Git, Docker Engine, and Docker Compose v2. Docker is not installed by this repository's scripts. Node.js is not required on the host for the Docker path.
- Inbound TCP `80` and `443` allowed for Caddy/nginx ACME and HTTPS, or outbound-only connectivity if using Cloudflare Tunnel.
- A long random `JWT_SECRET` (the installer generates one), and optionally an admin account and VAPID keys for reminders.
- Accurate system time (NTP), so TLS and ACME validation succeed.

## 1. Point DNS at the host

Create the DNS records for your chosen hostname:

| Type              | Name              | Value                 |
| ----------------- | ----------------- | --------------------- |
| `A`               | `hrt.example.com` | your VPS IPv4 address |
| `AAAA` (optional) | `hrt.example.com` | your VPS IPv6 address |

If your DNS provider supports it, start with the record **DNS only** (not proxied) while Caddy or nginx obtains its first Let's Encrypt certificate over HTTP-01. You can enable Cloudflare proxy after HTTPS works; see the Cloudflare options below.

Check propagation before requesting certificates:

```bash
dig +short A hrt.example.com
dig +short AAAA hrt.example.com
```

## 2. Prepare the host firewall

On Ubuntu/Debian with UFW:

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status verbose
```

Keep SSH on its configured port. Do **not** allow inbound `8787`. On hosts with another firewall manager (nftables, firewalld, or a provider security group), only permit SSH, HTTP, and HTTPS as well.

Docker-published ports can bypass UFW rules. This deployment avoids that by publishing the app on `127.0.0.1:8787` only; do not change `HRT_BIND_HOST` to `0.0.0.0`. Verify later with:

```bash
ss -lntp | grep 8787
```

You should see `127.0.0.1:8787`, not `0.0.0.0:8787` or `*:8787`.

## 3. Install Docker and the app

Install Docker Engine and the Compose v2 plugin from Docker's official instructions for your distribution. A Debian/Ubuntu example:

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

On Debian, replace the repository path `linux/ubuntu` with `linux/debian`; on Fedora/RHEL use Docker's official Fedora/RHEL repository. Alternatively use your distribution's Docker packages, as long as both Docker Engine and Compose v2 are available.

Clone the repository and run the preflight and installer:

```bash
git clone https://github.com/SmirnovaOyama/Oyama-s-HRT-Tracker.git
cd Oyama-s-HRT-Tracker

./install.sh --check
./install.sh --mode proxy --domain hrt.example.com --proxy caddy --yes
```

Replace `hrt.example.com` with your domain and choose `--proxy caddy` or `--proxy nginx` to match your proxy. For Cloudflare, use `--proxy cloudflare` (it sets `TRUSTED_IP_SOURCE=cf`); for Tailscale, use `--proxy tailscale`.

What the installer does in proxy mode:

- Runs the read-only Docker preflight first. Missing required dependencies stop the install before any files are changed.
- Creates `.env` from `docker/env.example` with a generated strong `JWT_SECRET` (mode 600); it never prints the secret.
- Prepares `./data` for uid 1000.
- Sets `HRT_BIND_HOST=127.0.0.1`, `HRT_PORT=8787`, `PUBLIC_APP_ORIGIN=https://hrt.example.com`, and `TRUSTED_IP_SOURCE` (`x-forwarded-for` for Caddy/nginx/Tailscale, `cf` for Cloudflare).
- Starts `docker compose -p oyama-hrt up -d --build` and waits for `http://127.0.0.1:8787/api/transparency`.
- Prints a reverse-proxy starting snippet. It does **not** edit your proxy configuration.

Inspect the generated non-secret settings when needed:

```bash
grep -E '^(PUBLIC_APP_ORIGIN|TRUSTED_IP_SOURCE|HRT_BIND_HOST|HRT_PORT)=' .env
docker compose -p oyama-hrt ps
```

Do not commit `.env` or expose it to other users.

## 4. Configure the HTTPS reverse proxy

### Option A: Caddy (recommended)

Install Caddy using the official packages for your distribution, or your distribution's `caddy` package, then edit `/etc/caddy/Caddyfile`:

```caddyfile
hrt.example.com {
    @wrangler_admin path /cdn-cgi/*
    respond @wrangler_admin 404

    reverse_proxy 127.0.0.1:8787
}
```

The `/cdn-cgi/*` block is defense in depth against Wrangler's local admin paths; the container and native service also disable those admin surfaces. Caddy obtains and renews the TLS certificate automatically (ports 80/443 must be reachable), appends/overwrites `X-Forwarded-For` with the client address, and keeps the app on loopback.

Apply and check it:

```bash
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl enable --now caddy
sudo systemctl reload caddy
sudo journalctl -u caddy -n 50 --no-pager
```

If you also run a Tor onion mirror on the same instance, you can advertise it on the clearnet site only:

```caddyfile
    header Onion-Location "http://<your-address>.onion"
```

Do not add HSTS or an HTTPS redirect on the onion listener itself.

### Option B: nginx

Use a **patched nginx**: 1.30.6+ or 1.31.7+ (the October 2026 security release). Install it and Certbot from your distribution packages, for example:

```bash
sudo apt-get update
sudo apt-get install -y nginx certbot python3-certbot-nginx
nginx -v
```

First create an HTTP-only site so the certificate can be issued, then add TLS. Start with `/etc/nginx/sites-available/hrt-tracker`:

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name hrt.example.com;

    location /.well-known/acme-challenge/ {
        root /var/www/html;
    }

    location / {
        proxy_pass http://127.0.0.1:8787;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        # Overwrite, do not append client-supplied headers: this is the one
        # trusted proxy in front of the app.
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Enable it, validate, reload, obtain the certificate, then replace the site with the final HTTPS block:

```bash
sudo ln -s /etc/nginx/sites-available/hrt-tracker /etc/nginx/sites-enabled/hrt-tracker
sudo nginx -t && sudo systemctl reload nginx
sudo certbot certonly --webroot -w /var/www/html -d hrt.example.com
```

Final `/etc/nginx/sites-available/hrt-tracker`:

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name hrt.example.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    listen [::]:443 ssl;
    server_name hrt.example.com;

    ssl_certificate /etc/letsencrypt/live/hrt.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/hrt.example.com/privkey.pem;

    location /cdn-cgi/ {
        return 404;
    }

    location / {
        proxy_pass http://127.0.0.1:8787;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
sudo nginx -t
sudo systemctl reload nginx
```

Confirm your nginx is at least `1.30.6` (or `1.31.7+` on the 1.31 branch). Keep `TRUSTED_IP_SOURCE=x-forwarded-for` in `.env` and make sure this nginx layer overwrites `X-Forwarded-For`; do not pass a client-supplied value through.

### Option C: Cloudflare Tunnel (no inbound web ports)

A Cloudflare Tunnel lets the origin keep ports 80/443 closed while Cloudflare serves HTTPS. Install `cloudflared` from Cloudflare's official instructions, authenticate, create a tunnel, and configure an ingress rule that points your hostname at the loopback app. Example configuration shape:

```yaml
tunnel: <your-tunnel-id>
credentials-file: /etc/cloudflared/<your-tunnel-id>.json
ingress:
  - hostname: hrt.example.com
    service: http://127.0.0.1:8787
  - service: http_status:404
```

Run it as a service (for example `sudo cloudflared service install`), route your hostname to the tunnel with the `cloudflared tunnel route dns` command from Cloudflare's documentation, then set the app mode:

```bash
./install.sh --mode proxy --domain hrt.example.com --proxy cloudflare --yes
```

In this arrangement:

- Cloudflare terminates TLS and sets `CF-Connecting-IP`; `TRUSTED_IP_SOURCE=cf` is already set by the installer.
- Keep the app on `127.0.0.1:8787` and do not open 8787 publicly.
- If you use `cloudflared` on a non-default port or another local reverse proxy, keep that local hop on loopback and verify which layer sets `CF-Connecting-IP`.
- Cloudflare features that inject scripts (Web Analytics, JS challenge bootstrap) conflict with the Worker's `script-src 'self'` CSP. Disable them for this hostname or add a nonce/hash; do not weaken the CSP with `'unsafe-inline'`.

### Option D: Cloudflare proxy in front of your origin

If you prefer Cloudflare's orange-cloud proxy in front of Caddy/nginx on the VPS:

1. Point the DNS record at the VPS and enable Cloudflare proxy.
2. Set SSL/TLS mode to **Full (strict)** and install a valid certificate on the origin: either a Cloudflare Origin Certificate on Caddy/nginx or a public certificate from Let's Encrypt.
3. Restrict origin port 443 to Cloudflare's published IP ranges, or use Cloudflare Authenticated Origin Pulls, so clients cannot bypass Cloudflare to spoof `CF-Connecting-IP`.
4. Run `./install.sh --mode proxy --domain hrt.example.com --proxy cloudflare --yes` so `TRUSTED_IP_SOURCE=cf` is set.
5. Keep Caddy/nginx's `/cdn-cgi/*` block and pass `Host: hrt.example.com` to the app.

Cloudflare Workers is a different deployment model (no origin VPS); follow [wiki/Deployment-Cloudflare.md](../wiki/Deployment-Cloudflare.md) instead. Cloudflare cannot terminate a raw TLS `hrt://` listener on port 9443; use Docker/VPS with direct exposed raw port if you need that protocol, or stick to HTTPS.

## 5. Verify the public service

Run these checks from the host and from an external network:

```bash
# App health directly on loopback
curl -fsS http://127.0.0.1:8787/api/transparency

# Public HTTPS endpoint
curl -fsS https://hrt.example.com/api/transparency

# HTTP should redirect or be handled by the proxy, not serve the app insecurely
curl -I http://hrt.example.com

# Confirm the app port is loopback-only
ss -lntp | grep 8787
```

Then open `https://hrt.example.com` in a browser and verify:

- Registration/sign-in works. Before exposing the instance widely, test with a non-admin account.
- Passkey sign-in is offered only when the browser supports WebAuthn on HTTPS; password + TOTP remains the fallback.
- If reminders are enabled, the site is served over HTTPS and Web Push keys are configured; notifications depend on the browser and push service.
- A test share link uses `https://hrt.example.com/...`, not `http://127.0.0.1:8787` or another hostname. If not, check `PUBLIC_APP_ORIGIN` and that the proxy passes the expected `Host` header.
- `/cdn-cgi/` paths return 404 through the proxy.
- Only 22, 80, and 443 are open publicly; 8787 is not.

## 6. Configuration and hardening checklist

Edit `.env` for optional settings, then recreate the container:

```bash
docker compose up -d --force-recreate
```

Important settings:

| Setting                            | Guidance                                                                                                                                                                |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `JWT_SECRET`                       | Generated by the installer; keep it secret and backed up. Changing it signs out every session.                                                                          |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD` | Optional built-in admin. Set both or neither, with a unique strong password.                                                                                            |
| `PUBLIC_APP_ORIGIN`                | `https://hrt.example.com` for share links and passkey origin when the proxy rewrites `Host`.                                                                            |
| `TRUSTED_IP_SOURCE`                | Match the one trusted layer in front: `x-forwarded-for` behind Caddy/nginx, `cf` behind Cloudflare, `none` only when no trusted proxy sets the header.                  |
| `ENVIRONMENT`                      | Do not set `development` on a public instance.                                                                                                                          |
| `HRT_BIND_HOST`, `HRT_PORT`        | Keep `127.0.0.1`; choose another loopback port only if 8787 is taken.                                                                                                   |
| `REMINDERS_ENABLED`                | Optional. Requires HTTPS and creates VAPID keys in `data/reminders/` on first start. Back them up with `./data`.                                                        |
| `HRT_RAW_ENABLED`                  | Optional raw TLS `hrt://` listener; see [wiki/Deployment-Docker.md](../wiki/Deployment-Docker.md#optional-hrt-transport). Do not expose its port through the web proxy. |

Additional hardening:

- Keep `.env` and `./data` mode/ownership restricted to the operator and uid 1000; never commit them.
- Enable SSH key login, disable password/root SSH login, and consider `fail2ban` or provider firewall rules.
- Enable automatic security updates for the OS and proxy; patch nginx promptly (CVE advisories in 2026 affect older versions).
- Add connection/request limits at the proxy where available. Docker's local runtime may enforce rate-limit bindings less strictly than Cloudflare, so proxy limits are useful.
- Do not add `'unsafe-inline'` to the CSP; fix Cloudflare script injection instead.
- After HTTPS works reliably, you may enable HSTS at the reverse proxy (`Strict-Transport-Security: max-age=31536000`). Do not send HSTS on onion/I2P listeners.
- Keep Docker and the repository checkout updated. Pin a release tag instead of tracking untested `main` commits.

## 7. Backups, updates, and rollback

Stop the app before copying data for a consistent backup:

```bash
# Backup (stop first; keep .env and data private)
docker compose -p oyama-hrt down
sudo tar -C /path/to/Oyama-s-HRT-Tracker -czf \
  /var/backups/hrt-tracker-$(date +%F).tar.gz .env data
docker compose -p oyama-hrt up -d
```

Store backups encrypted and offsite. They contain account metadata, sessions, encrypted backups/shares, avatars, and possibly VAPID/escrow keys, even though health payloads are encrypted.

Update using a release tag:

```bash
# 1. Back up first (above).
# 2. Fetch and check out the desired tag.
git fetch --tags
git checkout <release-tag>

# 3. Re-run preflight and idempotent installer with the same proxy mode.
./install.sh --mode proxy --domain hrt.example.com --proxy caddy --yes

# 4. Verify.
docker compose -p oyama-hrt ps
curl -fsS https://hrt.example.com/api/transparency
```

The installer keeps an existing `.env`/`JWT_SECRET` and `./data`; migrations run when the container starts. If a migration fails, stop the container, restore the previous backup and tag, then investigate; do not delete `./data` to start clean.

## Troubleshooting

| Symptom                                              | What to check                                                                                                                                                                                                              |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Caddy/nginx cannot obtain a certificate              | DNS A/AAAA points at this host, ports 80/443 are open in both provider and host firewall, no other web server occupies 80/443, and the DNS record is not proxied during HTTP-01 unless using a challenge that supports it. |
| 502 Bad Gateway                                      | The app container is not healthy or not listening on the configured loopback port. Check `docker compose -p oyama-hrt ps`, `docker compose -p oyama-hrt logs`, and `curl http://127.0.0.1:8787/api/transparency`.          |
| Login returns 503                                    | `JWT_SECRET` is missing or rejected by the Worker. Restore a strong generated secret in `.env`, recreate the container, and avoid known weak words.                                                                        |
| Share links use the wrong host                       | Set `PUBLIC_APP_ORIGIN=https://hrt.example.com` and ensure the proxy forwards `Host: hrt.example.com` (or the app's origin handling matches). Recreate the container after editing `.env`.                                 |
| Passkeys fail on the public domain                   | Verify HTTPS is valid, `PUBLIC_APP_ORIGIN` matches the browser origin, the proxy passes the expected Host, and the client browser supports WebAuthn. Password + TOTP should still work.                                    |
| All visitors share one rate-limit bucket             | `TRUSTED_IP_SOURCE` is `none` or the proxy header is not being set. Set `x-forwarded-for` behind one Caddy/nginx overwriting the header, or `cf` behind Cloudflare. Never trust a header without a matching proxy.         |
| Rate limit is easy to bypass                         | A client-supplied `X-Forwarded-For` or `CF-Connecting-IP` is being passed through. Make Caddy/nginx overwrite the header, or restrict the origin to Cloudflare/Tunnel.                                                     |
| Cloudflare injects scripts and the app fails to load | Disable Web Analytics/JS challenge injection for the hostname or add a nonce/hash; keep `script-src 'self'`.                                                                                                               |
| Port 8787 appears on `0.0.0.0`                       | `.env` has `HRT_BIND_HOST=0.0.0.0` or `--mode lan` was used. Switch back to proxy/loopback mode and restart; never expose it directly.                                                                                     |
| Container exits on start                             | Read `docker compose logs`; common causes are invalid `JWT_SECRET`, missing `.env`, `./data` not writable by uid 1000, or a port conflict.                                                                                 |

## Related documentation

- [DEPLOYMENT.md](./DEPLOYMENT.md) — short deployment guide
- [DEPLOYMENT-VPS.md](./DEPLOYMENT-VPS.md) — VPS provisioning, native Node/systemd path, operations
- [DEPLOYMENT-TOR.md](./DEPLOYMENT-TOR.md) — Tor onion mirror
- [DEPLOYMENT-I2P.md](./DEPLOYMENT-I2P.md) — I2P mirror
- [wiki/Deployment-Docker.md](../wiki/Deployment-Docker.md) — Docker settings, logs, backups, raw `hrt://`, escrow
- [wiki/Deployment-Cloudflare.md](../wiki/Deployment-Cloudflare.md) — Cloudflare Workers deployment
- [wiki/Security.md](../wiki/Security.md) — security checklist and vulnerability reporting
