# Deploying an onion mirror with Tor

English | [简体中文](./DEPLOYMENT-TOR.zh-CN.md)

This guide publishes **Oyama's HRT Tracker** as a Tor v3 onion service. The app stays on loopback (`127.0.0.1:8787`); the Tor daemon exposes it through an `.onion` address. You do not need a public IP address, a domain name, an open inbound firewall port, or a TLS certificate for an onion-only deployment.

For the general deployment overview, see [DEPLOYMENT.md](./DEPLOYMENT.md). For a public HTTPS deployment next to the onion mirror, see [DEPLOYMENT-CLEARNET.md](./DEPLOYMENT-CLEARNET.md) and [DEPLOYMENT-VPS.md](./DEPLOYMENT-VPS.md).

## How it works

```text
Tor Browser ──► Tor network ──► Tor daemon (HiddenServicePort) ──► 127.0.0.1:8787 (Docker app)
```

- The app is still the same Worker API and web app. Accounts, sessions, encrypted backups, shares, and avatars work as usual.
- Tor provides the network path. The app itself does **not** know each visitor's IP address, so leave `TRUSTED_IP_SOURCE=none`; per-address rate limits collapse into one shared bucket.
- The onion mirror is plain HTTP inside the Tor circuit. Do not force an HTTPS redirect or HSTS on the onion origin.
- Do not expose port `8787` directly to the internet. The Tor daemon reaches it over loopback.

## Requirements

- A Linux host with `systemd` and outbound access to the Tor network. A home server, a VPS, or a small always-on machine all work.
- Git, Docker Engine, and the Docker Compose v2 plugin for the recommended Docker path. Node.js is not needed on the host.
- The `tor` package, or an existing Tor daemon that can reach the app on loopback.
- Tor Browser on the client side (or any client pointed at a Tor SOCKS proxy).

Run the read-only preflight before deploying or changing files:

```bash
./install.sh --check
```

`./install.sh --check` runs `scripts/Dependency-Detection.sh --docker` and never installs packages, writes files, or uses `sudo`. The normal `./install.sh` run performs the same preflight before it writes `.env`, prepares `./data`, or starts a container.

## 1. Start the app on loopback

```bash
git clone https://github.com/SmirnovaOyama/Oyama-s-HRT-Tracker.git
cd Oyama-s-HRT-Tracker

./install.sh --check
./install.sh --mode loopback --yes

curl -fsS http://127.0.0.1:8787/api/transparency
```

`--mode loopback` is the default. It publishes `127.0.0.1:8787` only, creates `.env` with a generated `JWT_SECRET` (mode 600), and prepares `./data` for uid 1000. Wait until the transparency endpoint returns JSON.

If you prefer the native Node service on a VPS, follow [DEPLOYMENT-VPS.md](./DEPLOYMENT-VPS.md) and keep its systemd service on `127.0.0.1:8787`. The Tor configuration below works with either path.

## 2. Configure the Tor hidden service

### Debian / Ubuntu

```bash
sudo apt-get update
sudo apt-get install -y tor
```

The Debian package runs Tor as user `debian-tor`. Create the hidden-service directory with the ownership and permissions Tor expects:

```bash
sudo install -d -m 700 -o debian-tor -g debian-tor /var/lib/tor/hrt-tracker
```

### Fedora / Arch

```bash
# Fedora
sudo dnf install -y tor

# Arch
sudo pacman -S tor
```

On these distributions the service user is commonly `tor`. Create the directory with that owner instead:

```bash
sudo install -d -m 700 -o tor -g tor /var/lib/tor/hrt-tracker
```

If your package uses another user, check it with `systemctl cat tor` or `ps -o user= -C tor`.

### Add the hidden service to `torrc`

Add these lines to `/etc/tor/torrc`:

```text
HiddenServiceDir /var/lib/tor/hrt-tracker/
HiddenServicePort 80 127.0.0.1:8787
HiddenServiceVersion 3
```

- `HiddenServicePort 80 127.0.0.1:8787` maps onion port `80` to the app's loopback port `8787`.
- If you changed the app port with `./install.sh --port 18787`, change the target here to `127.0.0.1:18787`.
- Restart and enable Tor:

```bash
sudo systemctl enable --now tor
sudo systemctl restart tor
sudo systemctl status tor --no-pager
```

Wait a few seconds, then read the generated v3 address:

```bash
sudo cat /var/lib/tor/hrt-tracker/hostname
```

The output is a 56-character `.onion` hostname. Keep `/var/lib/tor/hrt-tracker/` private: it contains the service's private key. Anyone who copies it can impersonate your onion address.

### Test locally through Tor

If the system Tor daemon exposes its SOCKS listener on `127.0.0.1:9050`, test without a browser:

```bash
curl --socks5-hostname 127.0.0.1:9050 \
  http://<your-address>.onion/api/transparency
```

It can take 30–60 seconds after the first start for the onion service to become reachable. In Tor Browser, open `http://<your-address>.onion` directly. Do not open or port-forward `8787` on the firewall for Tor access.

## 3. Set the onion origin and review security settings

For a dedicated onion-only instance, set the public origin to the onion HTTP origin and keep the IP source disabled:

```dotenv
PUBLIC_APP_ORIGIN=http://<your-address>.onion
TRUSTED_IP_SOURCE=none
```

Use `http://`, not `https://`, and include no trailing path. Apply the change:

```bash
docker compose up -d --force-recreate
```

`docker compose restart` does not reload `.env`; use `--force-recreate` or re-run `./install.sh --mode loopback --yes`. Keep `.env` mode 600.

Why these settings matter:

- **No forced HTTPS.** An `.onion` origin is served over plain HTTP inside the Tor circuit. A redirect to `https://` or an `upgrade-insecure-requests` policy would break the mirror. The app does not require HTTPS to boot; it falls back when `crypto.subtle` is unavailable, and password + TOTP remains available when WebAuthn is absent.
- **Share links stay on the onion.** `shareOriginFor` returns the request origin when the hostname ends in `.onion`, so links minted on the onion address keep `.onion` even if `PUBLIC_APP_ORIGIN` points at a clearnet domain on the same instance. Verify this by creating a test share and checking that its URL starts with `http://<your-address>.onion/`.
- **Passkeys, service workers, and install prompts are optional.** Tor Browser and plain-HTTP onion origins may not offer WebAuthn, service workers, or PWA installation. Password + TOTP is the supported fallback; do not disable password login.
- **Dose reminders.** Web Push requires contacting browser push services over the internet and is not a reliable expectation for an onion-only instance. Leave `REMINDERS_ENABLED` off unless you have tested your threat model and client setup. The app's core logging, backups, and shares work without it.
- **Encryption claims.** Backups and share payloads keep their AES-256-GCM confidentiality, but Tor transport is classical ECC and must not be described as post-quantum; see [`docs/hrt-protocol/PQ_MIGRATION.md`](./hrt-protocol/PQ_MIGRATION.md#tor-and-i2p).

## 4. Combined clearnet + onion deployment

A single app instance can serve both a clearnet HTTPS domain and an onion mirror, but pay attention to client-address headers.

If the clearnet deployment sets `TRUSTED_IP_SOURCE=x-forwarded-for`, do **not** point `HiddenServicePort` directly at `127.0.0.1:8787`. An onion visitor could send an arbitrary `X-Forwarded-For` header and the app would trust it, letting the visitor choose a fresh rate-limit bucket. Choose one of these safe arrangements:

1. **Dedicated onion instance (simplest).** Run a separate app checkout/Compose project with its own `.env`, `./data`, and loopback port, using `TRUSTED_IP_SOURCE=none` and `PUBLIC_APP_ORIGIN=http://<your-address>.onion`. Point Tor at that port. Keep the clearnet instance separate.
2. **Header-overwriting loopback proxy.** Put a local reverse proxy between Tor and the app, so the proxy overwrites the client-address header before forwarding. For example, with Caddy on `127.0.0.1:8080`:

   ```caddyfile
   http://127.0.0.1:8080 {
       reverse_proxy 127.0.0.1:8787
   }
   ```

   Then use `HiddenServicePort 80 127.0.0.1:8080` in `torrc` and reload Tor. Caddy replaces any client-supplied `X-Forwarded-For` with its own loopback peer address (`127.0.0.1`), and passes the `.onion` `Host` header through, so onion share links still keep the `.onion` origin. All onion visitors then share the `127.0.0.1` bucket, which is unavoidable without a per-client address, but they can no longer spoof it.

For the clearnet side, keep the clearnet HTTPS origin in `PUBLIC_APP_ORIGIN`. On the clearnet reverse proxy you may advertise the mirror with an `Onion-Location` response header:

```caddyfile
header Onion-Location "http://<your-address>.onion"
```

Only add `Onion-Location` on the clearnet HTTPS site. Never add HSTS or an HTTP-to-HTTPS redirect on the onion listener.

## 5. Firewall, backups, and updates

- **Firewall:** opening inbound `80`, `443`, or `8787` is not required for an onion-only host. Allow outbound connections needed by Tor and Docker. Keep `8787` on loopback; verify with `ss -lntp | grep 8787`.
- **Backup the onion identity:** back up `/var/lib/tor/hrt-tracker/` (private key and hostname) together with `./data` and `.env` while the service is stopped. If the hidden-service directory is lost, the `.onion` address changes and old links stop working. Store the backup encrypted and readable only by the operator.
- **Backup app data:** stop the stack first, then archive `./data` and `.env` (or the VPS native data directory and `.dev.vars`). See [DEPLOYMENT-VPS.md](./DEPLOYMENT-VPS.md#5-backups-and-restore).
- **Update the app:** pin a release tag, back up, check out the new tag, and run `./install.sh --mode loopback --yes` (or `docker compose up -d --build`). The container applies migrations on start and keeps `./data`; the Tor hidden-service key is untouched.
- **Update Tor:** use your distribution's security updates and restart `tor` after upgrades. Keep the hidden-service directory mode `700` and owned by the Tor service user.
- **Keep consoles private:** if you run a Tor control port or other admin listener, keep it on loopback or authenticated; never expose it publicly.

## Troubleshooting

| Symptom                                           | What to check                                                                                                                                                                    |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hostname` file is missing                        | Tor failed to start; run `sudo journalctl -u tor -e`, check the `HiddenServiceDir` path and ownership/mode (`700`).                                                              |
| Onion address times out in Tor Browser            | Confirm Tor is running, wait 30–60 seconds, check `curl -fsS http://127.0.0.1:8787/api/transparency`, and verify `HiddenServicePort` points at the right loopback port.          |
| Browser shows a certificate/HTTPS error           | Use `http://<address>.onion`, not `https://`; do not add an HTTPS redirect or HSTS for the onion site.                                                                           |
| Share link points at clearnet                     | Check that the request reaches the app with the `.onion` `Host` header; on a dedicated onion instance set `PUBLIC_APP_ORIGIN=http://<address>.onion` and recreate the container. |
| Login works only with password, passkey missing   | Expected on clients without WebAuthn; password + TOTP is the fallback. Do not disable it.                                                                                        |
| Login fails or all users hit rate limits together | `TRUSTED_IP_SOURCE` should be `none` on an onion-only instance. Tor does not provide a per-client IP, so the rate limit is shared.                                               |
| Onion works, clearnet shows wrong client IPs      | Keep the clearnet proxy's `TRUSTED_IP_SOURCE` (`x-forwarded-for` or `cf`) and use the header-overwriting proxy for Tor as described above.                                       |

## Related documentation

- [DEPLOYMENT.md](./DEPLOYMENT.md) — deployment overview and Docker quick start
- [DEPLOYMENT-CLEARNET.md](./DEPLOYMENT-CLEARNET.md) — public HTTPS deployment
- [DEPLOYMENT-VPS.md](./DEPLOYMENT-VPS.md) — detailed VPS and native Node operations
- [DEPLOYMENT-I2P.md](./DEPLOYMENT-I2P.md) — I2P mirror
- [wiki/Deployment-Docker.md](../wiki/Deployment-Docker.md) — Docker settings, backups, and raw `hrt://`
- [wiki/Security.md](../wiki/Security.md) — hardening checklist
- [`docs/hrt-protocol/PQ_MIGRATION.md`](./hrt-protocol/PQ_MIGRATION.md#tor-and-i2p) — Tor/I2P compatibility and non-claims
