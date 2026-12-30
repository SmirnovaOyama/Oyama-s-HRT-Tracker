# Deploying an I2P mirror

English | [简体中文](./DEPLOYMENT-I2P.zh-CN.md)

This guide publishes **Oyama's HRT Tracker** inside I2P using an I2P HTTP server tunnel. The app stays on loopback (`127.0.0.1:8787`); an I2P router (i2pd or Java I2P) exposes it as a `.b32.i2p` destination, optionally reachable through a registered `.i2p` hostname. No public IP address, inbound firewall port, domain name, or TLS certificate is required for an I2P-only deployment.

For the general deployment overview, see [DEPLOYMENT.md](./DEPLOYMENT.md). For a public HTTPS deployment next to the I2P mirror, see [DEPLOYMENT-CLEARNET.md](./DEPLOYMENT-CLEARNET.md) and [DEPLOYMENT-VPS.md](./DEPLOYMENT-VPS.md).

## How it works

```text
I2P browser ──► I2P network ──► I2P HTTP server tunnel ──► 127.0.0.1:8787 (Docker app)
```

- The app remains the same Worker API and web app; accounts, encrypted backups, shares, and avatars work as usual.
- The I2P tunnel forwards HTTP to the app's loopback listener. Keep the local hop as plain HTTP; do not put a self-signed HTTPS listener in front of the app.
- I2P does not expose each visitor's IP address to the app. Leave `TRUSTED_IP_SOURCE=none`; per-address rate limits become one shared bucket.
- I2P destinations are usually written as `<base32-address>.b32.i2p`. Users need an I2P router and a browser configured to use its HTTP proxy (for example `127.0.0.1:4444` for the common i2pd or Java I2P defaults). A short `.i2p` name works only after it is registered in the reader's address book; the `.b32.i2p` address always works.

## Requirements

- A Linux host with `systemd` (or a machine that can keep the I2P router running) and outbound access to the I2P network.
- Git, Docker Engine, and Docker Compose v2 for the recommended Docker path; Node.js is not needed on the host.
- Either **i2pd** (lightweight C++ router) or **Java I2P**.
- An I2P-capable browser on the client side (configured to use the router's HTTP proxy).

Run the read-only preflight before deploying:

```bash
./install.sh --check
```

`./install.sh --check` forwards to `scripts/Dependency-Detection.sh --docker`; it does not install packages, write files, or use `sudo`. The normal `./install.sh` runs the same check before writing `.env`, preparing `./data`, or starting a container.

## 1. Start the app on loopback

```bash
git clone https://github.com/SmirnovaOyama/Oyama-s-HRT-Tracker.git
cd Oyama-s-HRT-Tracker

./install.sh --check
./install.sh --mode loopback --yes

curl -fsS http://127.0.0.1:8787/api/transparency
```

`--mode loopback` publishes only `127.0.0.1:8787`, creates `.env` with a generated `JWT_SECRET` (mode 600), and prepares `./data` for uid 1000. Wait for `/api/transparency` to return JSON before continuing.

If you use the native Node service described in [DEPLOYMENT-VPS.md](./DEPLOYMENT-VPS.md), keep its systemd service on `127.0.0.1:8787`; the I2P tunnel configuration below works with either app path.

## 2. Create the server tunnel

### Option A: i2pd

Install i2pd:

```bash
# Debian / Ubuntu
sudo apt-get update
sudo apt-get install -y i2pd

# Fedora
sudo dnf install -y i2pd

# Arch
sudo pacman -S i2pd
```

Edit the tunnel configuration file used by your package. The upstream default for a system-wide installation is `/var/lib/i2pd/tunnels.conf`; some distributions place it under `/etc/i2pd/` (or load `tunnels.d/*.conf`). Check your `/etc/i2pd/i2pd.conf` for the configured tunnels file or directory, and use the location your package actually reads.

Add a server tunnel:

```ini
[hrt-tracker]
type = http
host = 127.0.0.1
port = 8787
keys = hrt-tracker.dat
```

Start or restart i2pd and check its log:

```bash
sudo systemctl enable --now i2pd
sudo systemctl restart i2pd
sudo journalctl -u i2pd -n 50 --no-pager
```

On first start, i2pd generates the destination keys (for example `hrt-tracker.dat` under its data directory, commonly `/var/lib/i2pd/`). Open the i2pd web console on `http://127.0.0.1:7070/` (it should stay on loopback or be protected), find the `hrt-tracker` tunnel under **Tunnels**, and copy its `.b32.i2p` address. If your package protects the console with a username/password, use those credentials or read the address from the tunnel/key tooling documented by your package.

Set the upstream `Host` header so the app sees an `.i2p` origin. In the same tunnel section add `hostoverride`, replacing the value with your actual `.b32.i2p` address (no port):

```ini
[hrt-tracker]
type = http
host = 127.0.0.1
port = 8787
keys = hrt-tracker.dat
hostoverride = <your-address>.b32.i2p
```

Restart i2pd again:

```bash
sudo systemctl restart i2pd
```

Why `hostoverride`: by default i2pd's HTTP tunnel sends the upstream `Host` header based on the local `host` value (`127.0.0.1`). Setting it to the `.b32.i2p` address lets the app recognise the I2P origin, so share links minted there keep `.i2p` instead of falling back to a clearnet origin. Verify by creating a test share after deployment and checking its URL.

Do not expose the i2pd web console (`7070`) or proxies to the public internet. If you do not need the console remotely, keep it bound to `127.0.0.1`.

### Option B: Java I2P

Install Java I2P using your distribution package or the official installer, start the router, and open its router console (commonly `http://127.0.0.1:7657`). The exact menu labels vary by version.

1. Open **Hidden Services Manager**.
2. Create a new **HTTP Server** tunnel.
3. Set its target host to `127.0.0.1` and target port to `8787`.
4. Enable automatic start, save, and start the tunnel.
5. Copy the tunnel's `.b32.i2p` destination from the tunnel details or the router console.

Keep the Java I2P console (`7657`), HTTP proxy (`4444`), and SOCKS proxy on loopback or otherwise protected. Do not forward their ports on the VPS firewall.

## 3. Set the I2P origin and review security settings

For a dedicated I2P-only instance, set the public origin to the I2P address in `.env`:

```dotenv
PUBLIC_APP_ORIGIN=http://<your-address>.b32.i2p
TRUSTED_IP_SOURCE=none
```

Use `http://` and no path. Apply the change:

```bash
docker compose up -d --force-recreate
```

`docker compose restart` keeps the old environment; use `--force-recreate` (or re-run `./install.sh --mode loopback --yes`). Keep `.env` mode 600.

Important details:

- **No forced HTTPS.** Serve the I2P mirror over plain HTTP. A redirect to `https://`, an HSTS header, or `upgrade-insecure-requests` breaks it. The app boots without HTTPS and provides fallbacks when `crypto.subtle` or WebAuthn is absent; password + TOTP is the required fallback.
- **Share links keep the I2P origin.** `shareOriginFor` returns the request origin when the hostname ends in `.i2p`. For a dedicated instance, `PUBLIC_APP_ORIGIN` also ensures links point at the I2P address. For a combined deployment, the app must receive a `Host` ending in `.i2p`; the i2pd `hostoverride` setting above does that. Test a share URL before announcing the mirror.
- **Passkeys, service workers, and PWA installation are optional.** An I2P browser or plain-HTTP origin may not support WebAuthn, service workers, or installation. Do not disable password login.
- **Dose reminders.** Web Push requires reaching external browser push services and is not a reliable expectation for an I2P-only instance. Leave `REMINDERS_ENABLED` off unless you have tested your client setup. Core logging, encrypted backups, and share links work without it.
- **Encryption claims.** Backups and share payloads keep their AES-256-GCM confidentiality, but the I2P transport is classical ECC and must not be described as post-quantum; see [`docs/hrt-protocol/PQ_MIGRATION.md`](./hrt-protocol/PQ_MIGRATION.md#tor-and-i2p).

## 4. Combined clearnet + I2P deployment

A single app instance can serve a clearnet HTTPS site and an I2P mirror, but do not let I2P visitors spoof the client-address header.

If the clearnet side uses `TRUSTED_IP_SOURCE=x-forwarded-for` (Caddy or nginx) or `cf` (Cloudflare), a tunnel that forwards directly to `127.0.0.1:8787` lets an I2P visitor send an arbitrary `X-Forwarded-For` (or `CF-Connecting-IP`) value that the app might trust. Use one of these safe designs:

1. **Dedicated I2P instance (simplest).** Run a separate app checkout/Compose project with its own `.env`, `./data`, and loopback port, set `TRUSTED_IP_SOURCE=none` and `PUBLIC_APP_ORIGIN=http://<your-address>.b32.i2p`, and point the I2P tunnel at that port.
2. **Header-overwriting loopback proxy.** Put a local reverse proxy between the I2P tunnel and the app so it overwrites the client-address headers. For example, with Caddy on `127.0.0.1:8080`:

   ```caddyfile
   http://127.0.0.1:8080 {
       reverse_proxy 127.0.0.1:8787
   }
   ```

   Point the I2P tunnel at `127.0.0.1:8080` instead of `8787`. Caddy replaces any client-supplied `X-Forwarded-For` with its loopback peer address, and by default passes the incoming `Host` header through. If your i2pd configuration rewrites `Host`, set `hostoverride` to the `.b32.i2p` address, or make the proxy forward that host explicitly, so share links still detect `.i2p`. All I2P visitors then share one rate-limit bucket, which is unavoidable without a per-client address, but they cannot pick their own bucket.

On the clearnet side, keep the clearnet origin in `PUBLIC_APP_ORIGIN`. I2P has no standard `Onion-Location` equivalent; link the `.b32.i2p` address from your clearnet page only if you want to advertise it.

## 5. Firewall, backups, and updates

- **Firewall:** no inbound port needs to be opened for the I2P tunnel. Allow outbound connectivity for the I2P router and Docker. Keep `127.0.0.1:8787`, the I2P web console, and HTTP/SOCKS proxies off the public internet; verify with `ss -lntp`.
- **Back up the I2P destination key:** keep the tunnel key file (for example `hrt-tracker.dat`) backed up and private. If it is lost, the router generates a new destination and the `.b32.i2p` address changes, breaking links and the address book entry. Also back up `./data` and `.env` with the app stopped, as described in [DEPLOYMENT-VPS.md](./DEPLOYMENT-VPS.md#5-backups-and-restore).
- **Test through the I2P proxy:**

  ```bash
  curl --proxy http://127.0.0.1:4444 \
    http://<your-address>.b32.i2p/api/transparency
  ```

  Tunnel construction and LeaseSet publication can take several minutes after the first start. Use your router's configured HTTP proxy port if it is not `4444`.

- **Update the app:** pin a release tag, back up data, check out the new tag, and run `./install.sh --mode loopback --yes` (or `docker compose up -d --build`). Migrations run on start and the persistent data and I2P tunnel configuration stay in place.
- **Update the I2P router:** apply distribution security updates and restart i2pd or Java I2P after upgrades. If you change the tunnel port, update both the tunnel config and the app's `HRT_PORT`.

## Troubleshooting

| Symptom                                      | What to check                                                                                                                                                                                                                                                     |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No tunnel or `.b32.i2p` address appears      | Check `journalctl -u i2pd -e` (or the Java I2P logs). Verify the tunnel config file is in the directory your package reads and the key file directory is writable by the router user.                                                                             |
| `.b32.i2p` times out in the I2P browser      | Confirm the I2P router has completed startup and has outbound peers; wait several minutes for tunnels/LeaseSet; test the app with `curl -fsS http://127.0.0.1:8787/api/transparency` and verify the tunnel target port.                                           |
| Browser shows an HTTPS/certificate error     | Open `http://<address>.b32.i2p`, not `https://`; do not add an HTTPS redirect or HSTS.                                                                                                                                                                            |
| Share link points at clearnet or `127.0.0.1` | The app is seeing the wrong `Host` header. For a dedicated instance set `PUBLIC_APP_ORIGIN=http://<address>.b32.i2p`; for i2pd set `hostoverride = <address>.b32.i2p`; for a local proxy pass the original `.b32.i2p` Host. Then recreate/restart and test again. |
| Passkey unavailable                          | Expected when WebAuthn is absent; use password + TOTP.                                                                                                                                                                                                            |
| All users hit the same rate limit            | I2P does not expose per-client IPs. Keep `TRUSTED_IP_SOURCE=none` on an I2P-only instance and add connection limits at the router/proxy; do not enable a header source without a trusted overwriting proxy.                                                       |
| i2pd web console is reachable publicly       | Bind the console to `127.0.0.1` or protect it; block ports `7070`/`4444`/`7657` in the firewall.                                                                                                                                                                  |

## Related documentation

- [DEPLOYMENT.md](./DEPLOYMENT.md) — deployment overview and Docker quick start
- [DEPLOYMENT-CLEARNET.md](./DEPLOYMENT-CLEARNET.md) — public HTTPS deployment
- [DEPLOYMENT-VPS.md](./DEPLOYMENT-VPS.md) — detailed VPS and native Node operations
- [DEPLOYMENT-TOR.md](./DEPLOYMENT-TOR.md) — Tor onion mirror
- [wiki/Deployment-Docker.md](../wiki/Deployment-Docker.md) — Docker settings, backups, and raw `hrt://`
- [wiki/Security.md](../wiki/Security.md) — hardening checklist
- [`docs/hrt-protocol/PQ_MIGRATION.md`](./hrt-protocol/PQ_MIGRATION.md#tor-and-i2p) — Tor/I2P compatibility and non-claims
