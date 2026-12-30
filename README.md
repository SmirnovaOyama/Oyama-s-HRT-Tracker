<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/images/hero-dark.png" />
    <img src="./docs/images/hero-light.png" alt="Oyama's HRT Tracker on a phone: the current estimated estradiol level, today's dose and the hormone level timeline, next to a month of estradiol levels" />
  </picture>
</p>

<p align="center">
  <b>English</b>
  &nbsp;&nbsp;&nbsp;
  <a href="./docs/README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  Log your HRT doses and see the hormone levels they produce. Private, open source and free of charge.
</p>

<p align="center">
  <a href="https://hrt.mahiro.uk"><b>Download your data</b></a>
  &nbsp;&nbsp;&nbsp;
  <a href="https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/releases/latest"><b>macOS and Windows</b></a>
  &nbsp;&nbsp;&nbsp;
  <a href="#support-the-project"><b>Support the project</b></a>
</p>

> [!IMPORTANT]
> The hosted site, [hrt.mahiro.uk](https://hrt.mahiro.uk), is no longer available and only offers a download of your data.

# Quick start

- **Deploy with Docker:** run `./install.sh --check` (read-only dependency preflight), then `./install.sh` from the repository root. See [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) or [简体中文](./docs/DEPLOYMENT.zh-CN.md).
- **Expose the service publicly or anonymously:** detailed English/Chinese guides cover [clearnet HTTPS](./docs/DEPLOYMENT-CLEARNET.md) ([中文](./docs/DEPLOYMENT-CLEARNET.zh-CN.md)), [VPS deployment](./docs/DEPLOYMENT-VPS.md) ([中文](./docs/DEPLOYMENT-VPS.zh-CN.md)), [Tor onion services](./docs/DEPLOYMENT-TOR.md) ([中文](./docs/DEPLOYMENT-TOR.zh-CN.md)), and [I2P](./docs/DEPLOYMENT-I2P.md) ([中文](./docs/DEPLOYMENT-I2P.zh-CN.md)).
- **Build a macOS DMG for personal use:** on a Mac, run `./package-macos.sh --check`, then `./package-macos.sh` (checks Xcode CLT, Node, Rust and Rust targets first). See [docs/PACKAGING.md](./docs/PACKAGING.md) or [简体中文](./docs/PACKAGING.zh-CN.md) for macOS, Windows MSI/EXE, Linux AppImage/deb/rpm, and Android APK dependencies and commands.

# Table of Contents

- [Quick start](#quick-start)
- [Introduction](#introduction)
- [Support the project](#support-the-project)
- [Features](#features)
  - [Why it is different](#why-it-is-different)
  - [Hormone levels](#hormone-levels)
  - [Doses and plans](#doses-and-plans)
  - [Lab results](#lab-results)
  - [Supplies](#supplies)
  - [Backup and sharing](#backup-and-sharing)
  - [Where the model comes from](#where-the-model-comes-from)
- [Command-line tools](#command-line-tools)
- [Self-hosting](#self-hosting)
- [Packaging desktop apps](#packaging-desktop-apps)
- [Contributing](#contributing)
- [For AI contributors](#for-ai-contributors)
- [Maintainers](#maintainers)
- [Legal](#legal)

# Introduction

**Oyama's HRT Tracker** is a privacy-focused tool for logging hormone replacement therapy and simulating the hormone levels your doses produce. It has a feminizing mode (estradiol, plus cyproterone acetate and other adjuncts) and a masculinizing mode (testosterone, plus blockers and aromatase inhibitors), and it can log user-named custom medications too.

**Runs in the browser, as an installable app, on macOS and Windows, or on your own server.**

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/images/gallery-dark.png" />
    <img src="./docs/images/gallery-light.png" alt="Six screens of the app: overview, hormone level timeline, what-if, dose history, lab results and logging a dose" />
  </picture>
</p>

From left to right: the overview with the current estimate, a month of estradiol levels, the what-if planner, the dose history, lab results next to the model, and logging a new dose. The screenshots use sample records; to make them again, see [design/readme](./design/readme/README.md).

> [!WARNING]
> **Not medical advice.** This app shows estimates from a pharmacokinetic model. They can differ substantially from your real hormone levels and are no substitute for blood tests or a clinician. Do not start, stop or change any medication based on this app alone.

# Support the project

The tracker is free and will remain free: there are no subscriptions, paid features or advertisements, and donations never unlock or add anything. If you find it useful and wish to support it, you may make a donation. Donations are **optional and never required**.

Why donations are needed: the public instance, the domain, and the AI calls used during development all incur real costs. If funding remains insufficient for an extended period, development will slow down.

- Monero: `86fnX9pg9VqD5SjJNDjbxKemf5wEvHz7mDojKztJyov8PVKCGVeC7QKijLQrb9QT7KabaXhXFn3HoPbDvWAk6dYrUBgB9p5`
- Bitcoin: `bc1qdgfj0rm0tguna4nk36lxmeq45h59hscusrthk2`

See [DONATE.md](./docs/DONATE.md) for how donations are split (40% project, 30% @fantuanmtf, 30% @SmirnovaOyama).

# Features

## Why it is different

- **Private by default**: your records stay in your browser unless you turn on cloud backup or make a share link, and both are end-to-end encrypted.
- **Open source**: every line is public under the MIT License, so anyone can check how the estimates are made.
- **Free**: no subscriptions, no paid features, no ads. Donations are optional and never unlock anything; see [DONATE.md](./docs/DONATE.md).
- **Available in nine languages**: Simplified Chinese, Traditional Chinese, Cantonese, English, Japanese, Korean, Turkish, Russian and Ukrainian.

## Hormone levels

- See the estimated level over time: estradiol in pg/mL, cyproterone acetate and other modeled adjuncts in ng/mL, and total testosterone in ng/dL
- Estradiol by injection (benzoate, valerate, cypionate, enanthate, and undecylate in beta), oral, sublingual, gel and patch
- Testosterone by injection (cypionate, enanthate, undecanoate) and gel
- Modeled adjuncts: oral progesterone, spironolactone, anastrozole, letrozole, exemestane, and depot leuprorelin/triptorelin; bicalutamide remains an opt-in model
- Log medroxyprogesterone acetate, raloxifene and custom medications (with your own name); they have no level model, so they draw no curve
- For sublingual doses, select how long the tablet is held (2 to 15 minutes) or enter a custom time
- Once enough lab results are logged, the timeline draws a typical-error band around the estimate

## Doses and plans

- Record what you take and how often; the overview shows what is due today and logs it with one tap
- Set your own target range in Settings, General, or turn it off; the overview, chart and forecast follow it on this device
- Turn on dose reminders on the Plan page: the browser notifies you at your chosen times, and the calendar file remains available
- Compare continuing the current regimen with a planned change in the what-if view
- Look back on a year: an animated pixel winter landscape grown from your doses and estimated levels, with its totals, estimated levels and lab results, to save as an image made on the device
- Save the overview or year in review as an image, choosing what it shows in a live preview before saving

## Lab results

- Log blood test results and see them on the curve next to the estimate
- Calibrate the estradiol model to you with EKF, OU-Kalman, MIPD, Full Bayes or Personal PK (a level per route, clearance and absorption speed, sampled with MCMC), or edit its parameters by hand
- Export a report as a PDF laid out in the app's design, with a current-medicines and latest-labs summary and doses grouped by month

## Supplies

- Track the remaining quantity of each medicine
- Logged doses are subtracted automatically, and the overview warns you before you run out

## Backup and sharing

- Back up to the cloud with end-to-end encryption, or export a file
- Share a read-only link to your dose history and curve; the key lives only in the link, and lab results, weight and account details are never included
- Read the [privacy notice](./docs/PRIVACY.md) for full details

## Where the model comes from

The estradiol pharmacokinetic model is based on `PKcore.swift` and `PKparameter.swift` by **@LaoZhong-Mihari**, from the **[HRT-Recorder-PKcomponent-Test](https://github.com/LaoZhong-Mihari/HRT-Recorder-PKcomponent-Test)** repository. Its three-compartment structure, two-part injection depot kinetics and sublingual absorption tiers come from there.

This project has since adjusted and extended the model: it adds testosterone (injection esters, gel and patch) for the masculinizing mode, cyproterone acetate on its own curve, and estradiol undecylate injections; it revises the gel and sublingual handling; and it can calibrate the estradiol curve against your lab results. See [Algorithm Explanation.md](./docs/Algorithm%20Explanation.md) for the details.

# Command-line tools

The offline tools live in the separate **[Oyama-s-HRT-Tracker-Tools](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker-Tools)** repository. [`hrt-tool`](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker-Tools/blob/main/tools/hrt-tool/README.md) is a pre-release command-line client for the same data:

- `status` shows the current estimate, the projected curve and recent blood tests;
- `add dose` records a dose interactively;
- `proxy socks5://…` connects through Tor or I2P, with DNS resolved by the proxy;
- the vault, sessions and named connections are encrypted at rest.

The CLI is experimental; the website does not depend on it and never handles OpenPGP keys or passphrases. Build and release downloads are in the [Tools repository](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker-Tools).

# Self-hosting

This section documents the Docker and [Cloudflare](#cloudflare) setups. The short guide is [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) ([简体中文](./docs/DEPLOYMENT.zh-CN.md)); full operator notes are in the [wiki](wiki/Deployment.md).

## Docker

The Docker image runs the complete app locally, including the Worker API, D1
database, and R2-compatible avatar storage. Data is kept in the project's `./data`
directory and survives container restarts. The image is built from source on
your machine, so you need Git and Docker with Compose.

The fastest path is the one-command installer in the repository root. It checks
the environment first and does not install Docker itself.

```bash
git clone https://github.com/SmirnovaOyama/Oyama-s-HRT-Tracker.git
cd Oyama-s-HRT-Tracker
./install.sh --check     # read-only preflight (same as Dependency-Detection.sh --docker)
./install.sh             # checks, then asks: loopback, public domain, or LAN
```

`./install.sh` forwards to `scripts/docker-install.sh`. Before it writes `.env`,
prepares `./data`, or starts a container, it runs `scripts/Dependency-Detection.sh --docker`,
which checks the app version and release tag, Docker, Compose, the daemon, `.env`,
`./data`, and the port; the Docker path does not need Node.js on the host. An app
version older than 1.5.2 fails the check, and a checkout that is not a release
tag gets a warning. `./install.sh` then creates `.env` with a generated
`JWT_SECRET` (mode 600), prepares `./data` for uid 1000, starts the Compose
stack, and waits for `/api/transparency`. It never prints the secret. For a
public domain it keeps the app on loopback and prints a Caddy, nginx, Cloudflare,
or Tailscale configuration to finish; it does not edit your proxy. Use
`--dry-run` to see the plan, `--yes --mode loopback` for an unattended loopback
install, or `--mode lan --port 18787` for a trusted LAN without TLS.

If you prefer the manual path:

```bash
cp docker/env.example .env
# Replace JWT_SECRET in .env with the output of:
openssl rand -base64 48
mkdir -p ./data
sudo chown 1000:1000 ./data
docker compose up -d --build
```

Then open <http://localhost:8787>. The port is published on `127.0.0.1` only,
so the app is not reachable from the LAN by default. Keep it that way unless a
reverse proxy sits in front, or deliberately set `HRT_BIND_HOST=0.0.0.0` in
`.env` (or use `./install.sh --mode lan`). LAN mode has no TLS; never
expose it directly to the internet.

The first build takes a few minutes. To update later, pull the new code and
rebuild; your data in `./data` is kept:

```bash
git pull
docker compose up -d --build
```

### Dose reminders

Set `REMINDERS_ENABLED=1` in `.env` to offer reminders on the Plan page. The
container makes its own push keys in `./data` and then contacts the push service
of each browser that switches reminders on (Google, Mozilla, Apple or
Microsoft). Browsers need https for this, except on `localhost`. What is stored
is described under [Privacy](docs/PRIVACY.md#dose-reminders).

### Plain http and https

To open the app over plain http from another device (for example
`http://192.168.1.5:8787`), set `HRT_BIND_HOST=0.0.0.0` in `.env` or run
`./install.sh --mode lan --port 18787`, or put the container behind a
reverse proxy first. Backups, exports and share links stay end-to-end encrypted
over plain http too. Browsers do hold back a few features until the page is
served over https (or opened as `localhost`): installing it as an app, offline
access to the app shell and pages you have already opened, and passkey sign-in.
To get those, put the container behind any https
reverse proxy, such as [Caddy](https://caddyserver.com/docs/quick-starts/reverse-proxy)
(`caddy reverse-proxy --from your.domain --to localhost:8787`) or
[Tailscale Serve](https://tailscale.com/kb/1312/serve).

[Caddy](https://caddyserver.com/docs/quick-starts/reverse-proxy)

### Database schema

The schema is defined only by the files in `migrations/`. The container applies
them on every start, and a volume created by an older image is reconciled first
(`docker/reconcile.mjs`), so upgrading needs nothing from you.

For a Cloudflare deployment, run the same two steps once before deploying a
build that includes migration `0000`:

```bash
npm run wrangler:migrate:reconcile
npm run wrangler:migrate:remote
```

Web and Docker builds use same-origin `/api` requests by default. Desktop and
other custom-protocol builds should set `VITE_API_ORIGIN` to their Worker/API
origin at build time; the release workflow supplies the hosted origin.

To stop the app without deleting its data:

```bash
docker compose down
```

Without Compose, build and run the image with plain Docker:

```bash
docker build -t hrt-tracker:local .
docker run -d --name hrt-tracker \
  -p 127.0.0.1:8787:8787 \
  --env-file .env \
  -v "$(pwd)/data:/data" \
  hrt-tracker:local
```

The mapping above is loopback-only. Use `-p 8787:8787` only if you intend to
expose the container to the LAN, and never expose it directly to the internet:
put a TLS-terminating reverse proxy (or a Tor/I2P daemon) in front instead.

`ADMIN_USERNAME` and `ADMIN_PASSWORD` are optional. When used, set both. The
container uses Wrangler's local workerd runtime and local persistent D1/R2
resources; it does not connect to the Cloudflare production database or bucket.

`TRUSTED_IP_SOURCE` is optional too. The default is `none`, because a client
can set either forwarding header itself. Set `cf` only when Cloudflare is
actually in front and its edge overwrites `CF-Connecting-IP`; set
`x-forwarded-for` only when exactly one trusted reverse proxy in front appends
the client address. With `none`, each endpoint gets one shared limit instead
of one per address. `scripts/docker-install.sh` sets these values for its modes; if
you configure a proxy by hand, make it overwrite the matching header rather
than passing the client's value through.

`PUBLIC_APP_ORIGIN` (for example `https://hrt.example.com`) is optional. Share
links use it, and passkey sign-in accepts it when the proxy does not pass the
browser's `Host` header through.

The workflow in `.github/workflows/docker-publish.yml` validates pull requests
and publishes `linux/amd64` and `linux/arm64` images to GitHub Container Registry
for `main`, version tags, and manual runs. That package is private for now, so
pulling it without access fails; build from source as shown above.

## Cloudflare

`wrangler.toml` points at the maintainer's own database and bucket. Those IDs
only work inside the maintainer's Cloudflare account, so replace them with
resources you create in yours. Everything below runs from your clone of the
repository.

1. **Sign in**

   ```bash
   npm install
   npx wrangler login
   ```

2. **Create the database**

   ```bash
   npx wrangler d1 create hrt-tracker-prod
   ```

   Copy the `database_id` it prints into the `[[d1_databases]]` block of
   `wrangler.toml`, replacing the one there. Keep the name `hrt-tracker-prod`:
   the npm scripts below use it.

3. **Create the avatar bucket**

   ```bash
   npx wrangler r2 bucket create hrt-tracker-avatars
   ```

   Set `bucket_name` in the `[[r2_buckets]]` block to `hrt-tracker-avatars`
   (or whatever name you chose). R2 has to be enabled once in the Cloudflare
   dashboard before the first bucket can be created.

4. **Remove the preview blocks**

   Delete every `[[previews.*]]` block at the end of `wrangler.toml`. They point
   at the maintainer's preview database and are only used by pull request
   previews in Workers Builds. If you want previews too, create a second
   database and bucket and put their names and ID there instead.

5. **Create the tables**

   ```bash
   npm run wrangler:migrate:remote
   ```

   Run this again after pulling updates that add files to `migrations/`.

6. **Deploy**

   ```bash
   npm run build
   npx wrangler deploy
   ```

   Wrangler prints a `workers.dev` address. To use your own domain, add it under
   the Worker's Settings, Domains & Routes in the Cloudflare dashboard. If share
   links should use a different address than the one people open, set the
   variable `PUBLIC_APP_ORIGIN` (for example `https://hrt.example.com`).

7. **Set the secrets**

   Sign-in needs `JWT_SECRET`, so set it right after the first deploy.

   ```bash
   openssl rand -base64 48 | npx wrangler secret put JWT_SECRET
   # Optional built-in admin account, set both or neither
   npx wrangler secret put ADMIN_USERNAME
   npx wrangler secret put ADMIN_PASSWORD
   ```

   Dose reminders are offered once the Worker has a key pair for Web Push. Make
   it once and keep it; a new pair stops every device's reminders until the app
   is next opened there. The first command prints both keys. Run it only once:
   every run makes another pair, and two halves of different pairs do not work.

   ```bash
   npm run reminders:keys
   npx wrangler secret put VAPID_PUBLIC_KEY
   npx wrangler secret put VAPID_PRIVATE_KEY
   ```

To deploy on every push instead, connect your fork in the Worker's Settings,
Builds, with build command `npm run build` and deploy command
`npx wrangler deploy`, after committing the `wrangler.toml` changes above to
your fork.

## Attribution

If you deploy this app publicly, please:

1. **Keep the original algorithm credits**: Visibly link back to the [HRT-Recorder-PKcomponent-Test](https://github.com/LaoZhong-Mihari/HRT-Recorder-PKcomponent-Test) repository.

2. **Respect the license**: Ensure you follow any licensing terms associated with the original algorithm code.

# Packaging desktop apps

Desktop builds are [Tauri 2](https://tauri.app/) shells around the same web build. Full dependency lists, commands, signing notes, and troubleshooting for every target are in [docs/PACKAGING.md](./docs/PACKAGING.md) ([简体中文](./docs/PACKAGING.zh-CN.md)).

- **macOS DMG:** on a Mac, run `./package-macos.sh --check`, then `./package-macos.sh --api-origin https://your.server`. The script checks macOS, Xcode Command Line Tools, Node.js 22.23.4+, Rust, and the required Rust target(s) before installing or building. Output: `src-tauri/target/<target>/release/bundle/dmg/*.dmg`. Use `--universal` for an Apple silicon + Intel DMG, or omit `--api-origin` for a local-first build.
- **Windows MSI / NSIS `.exe`:** build on Windows with Visual Studio Build Tools (Desktop development with C++, MSVC + Windows SDK), WebView2 Runtime, Rust MSVC, and Node.js 22. `npm run tauri:build` produces an MSI under `src-tauri/target/release/bundle/msi/`; add `-- --bundles nsis` for `src-tauri/target/release/bundle/nsis/*.exe`.
- **Linux AppImage / deb / rpm:** install WebKitGTK 4.1 and your distro's build tools (see the packaging guide for Debian/Ubuntu, Fedora, and Arch commands), then run `npm run tauri:build -- --bundles appimage` (or `appimage,deb,rpm`). Outputs are under `src-tauri/target/release/bundle/`.
- **Android APK:** not configured in this repository yet (no `src-tauri/gen/android`). The packaging guide lists the JDK 17, Android SDK/NDK, and Rust target steps, plus PWA and Trusted Web Activity alternatives.
- **Release CI:** `.github/workflows/release.yml` builds the macOS universal DMG and Windows MSI for version tags. It requires the `VITE_API_ORIGIN` repository variable and signs/notarizes macOS when the optional `APPLE_*` secrets are present; there are no Linux or Android release jobs.

# Contributing

Contributions are welcome, and you do not need to be a programmer to help. See [CONTRIBUTING.md](./.github/CONTRIBUTING.md) for running the app locally, a map of the code, adding a translation and making a release, and please follow the [Code of Conduct](./.github/CODE_OF_CONDUCT.md). To report a security problem, see [SECURITY.md](./.github/SECURITY.md).

# For AI contributors

If you are an AI agent working in this repository, read [docs/AI-GUIDE.md](./docs/AI-GUIDE.md) before changing code. It maps the repository structure and modules, the data and trust boundaries, the checks CI runs, and the rules for changing the model, database, API, and deployment scripts.

The guide is in English so different agents and tools can share one canonical reference. This README and [CONTRIBUTING.md](./.github/CONTRIBUTING.md) stay bilingual for people.

# Maintainers

<p align="center">
  <b>Maintainers</b>
  <br />
  everyone on this planet
  <br />
  The one cannot be defeated
  <br />
  <br />
  <b>Original model</b>
  <br />
  <a href="https://github.com/LaoZhong-Mihari">@LaoZhong-Mihari</a>
  <br />
  <br />
  <b><a href="https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/graphs/contributors">Contributors</a></b>
  <br />
  <br />
  <a href="https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/graphs/contributors">
    <img src="https://contrib.rocks/image?repo=xunxunProjects/Oyama-s-HRT-Tracker" alt="Contributors" />
  </a>
</p>

To report a bug or suggest an improvement, [open an issue](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/issues/new/choose).

Wishing steady progress and good health to everyone who uses this tool.

# Legal

**Oyama's HRT Tracker is for information only and is not medical advice. Its estimates come from a model and can differ substantially from your real levels. Use it at your own risk, and consult a clinician about any change to your treatment.**

This project is released under the MIT License; see [LICENSE](./LICENSE). How your data is handled is described in the [privacy notice](./docs/PRIVACY.md).
