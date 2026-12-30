# Packaging desktop and mobile apps

This guide explains how to build distributable packages for **Oyama's HRT Tracker**: macOS DMG, Windows MSI and NSIS `.exe`, Linux AppImage/deb/rpm, and Android APK. It lists the dependencies each platform needs and the exact commands and output paths.

English | [简体中文](./PACKAGING.zh-CN.md)

For deployment instead of packaging, see [DEPLOYMENT.md](./DEPLOYMENT.md).

## Support matrix

| Target                | Produced by release CI? | Local build                            | Host needed                       | Output                                                |
| --------------------- | ----------------------- | -------------------------------------- | --------------------------------- | ----------------------------------------------------- |
| Web / PWA             | Cloudflare deploy       | `npm run build`                        | Any OS                            | `dist/` (deploy to Cloudflare or Docker)              |
| macOS DMG             | Yes, universal DMG      | Yes, `./package-macos.sh` or Tauri CLI | macOS                             | `src-tauri/target/<target>/release/bundle/dmg/*.dmg`  |
| Windows MSI           | Yes                     | Yes, Tauri CLI                         | Windows                           | `src-tauri/target/release/bundle/msi/*.msi`           |
| Windows NSIS `.exe`   | No                      | Yes, `--bundles nsis`                  | Windows                           | `src-tauri/target/release/bundle/nsis/*.exe`          |
| Linux AppImage        | No                      | Yes, `--bundles appimage`              | Linux                             | `src-tauri/target/release/bundle/appimage/*.AppImage` |
| Linux `.deb` / `.rpm` | No                      | Yes, `--bundles deb,rpm`               | Linux                             | `src-tauri/target/release/bundle/{deb,rpm}/`          |
| Android APK           | No                      | Requires Tauri Android init            | Linux/macOS/Windows + Android SDK | `src-tauri/gen/android/app/build/outputs/apk/`        |

The repository's `src-tauri/tauri.conf.json` lists bundle targets `["dmg", "app", "msi"]`, so Linux and NSIS bundles need a `--bundles` override on the command line (or a config edit). The existing release workflow (`.github/workflows/release.yml`) only builds the macOS universal DMG and Windows MSI; it has no Linux or Android job. Android is not initialized yet: there is no `src-tauri/gen/android` project in the repository.

## Common prerequisites

- **Node.js 22.23.4+** and npm (CI uses Node 22; security baseline is 22.23.4).
- **Git** and a clone of the repository.
- **Rust stable** through [rustup](https://rustup.rs/); Tauri 2 is pinned through `src-tauri/Cargo.lock` (Tauri 2.12.7 at the time of writing).
- Platform dependencies listed below.
- No version bump is needed for a PR; `python3 scripts/set_version.py --check` verifies that `package.json`, the lockfile, `src-tauri/tauri.conf.json`, and the Cargo files agree.

Install dependencies once in the repository root:

```bash
npm ci
```

`npm run tauri:build` runs `npm run build` (Vite production build) first through `beforeBuildCommand`, then compiles the Rust shell and bundles it. `npm run tauri:dev` is for development; see [wiki/Deployment-Local.md](../wiki/Deployment-Local.md).

### `VITE_API_ORIGIN` for desktop builds

Desktop shells load the frontend through a custom protocol, so relative `/api` requests cannot reach a server. Set `VITE_API_ORIGIN` to your deployed API/Worker origin at build time:

```bash
VITE_API_ORIGIN=https://hrt.example.com npm run tauri:build
```

- It must be a **bare HTTP(S) origin**: scheme + host (+ port), with no path, query, fragment, or credentials. Examples: `https://hrt.example.com`, `http://127.0.0.1:8787`. A trailing slash is accepted by `scripts/tauri.mjs` and normalized.
- `scripts/tauri.mjs` validates the value and injects it into Tauri's `connect-src` CSP for both development and release builds. An invalid value stops the build with an error.
- If omitted, the app still works local-first (records stay in the app), but sign-in, cloud backup, share links, and other server features cannot connect. The release workflow requires a repository variable named `VITE_API_ORIGIN` and fails if it is empty.

## macOS DMG

### Requirements

- A Mac running macOS with **Xcode Command Line Tools**:
  ```bash
  xcode-select --install
  ```
- Node.js 22.23.4+, npm, Git.
- Rust stable via rustup:
  ```bash
  curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y
  source "$HOME/.cargo/env"
  ```
- Rust target(s):
  - Current Mac (default in `./package-macos.sh`): Apple silicon `aarch64-apple-darwin`, or Intel `x86_64-apple-darwin`.
  - Universal DMG (both architectures): both targets.

  ```bash
  rustup target add aarch64-apple-darwin x86_64-apple-darwin
  ```

### Personal build script: `./package-macos.sh`

The root script builds a DMG for your own use and **checks dependencies first**. If something is missing, it prints every failed item with the fix and exits before running `npm ci` or building.

```bash
./package-macos.sh --check
./package-macos.sh --api-origin https://hrt.example.com
./package-macos.sh --universal --api-origin https://hrt.example.com
```

| Option             | Meaning                                                                                                                    |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `--check`          | Run the environment preflight only and exit.                                                                               |
| `--universal`      | Build one DMG for Apple silicon and Intel Macs (needs both Rust targets). Default builds for this Mac's architecture only. |
| `--api-origin URL` | Set `VITE_API_ORIGIN` (also reads the `VITE_API_ORIGIN` environment variable).                                             |
| `--skip-install`   | Skip `npm ci` and reuse existing `node_modules`.                                                                           |
| `-h`, `--help`     | Show usage.                                                                                                                |

What it does after the preflight passes:

1. Runs `npm ci` (unless `--skip-install`).
2. Runs `VITE_API_ORIGIN=... npm run tauri:build -- --target <rust-target>`.
3. Prints the produced DMG path(s) under `src-tauri/target/<target>/release/bundle/dmg/`.

Target names: `aarch64-apple-darwin` (Apple silicon), `x86_64-apple-darwin` (Intel), `universal-apple-darwin` (universal).

### Manual Tauri build

```bash
# This Mac's architecture
npm run tauri:build -- --target "$(uname -m | sed 's/arm64/aarch64/; s/x86_64/x86_64/')-apple-darwin"

# Universal DMG (both Rust targets required)
VITE_API_ORIGIN=https://hrt.example.com npm run tauri:build -- --target universal-apple-darwin
```

Output: `src-tauri/target/<target>/release/bundle/dmg/*.dmg`.

### Signing, notarization, and Gatekeeper

`src-tauri/tauri.conf.json` uses ad-hoc signing (`signingIdentity: "-"`) when no Apple Developer ID is configured. An ad-hoc/unsigned DMG works for personal use, but macOS Gatekeeper warns on first launch. Open the app once, then go to **System Settings → Privacy & Security → Open Anyway**, or run:

```bash
xattr -dr com.apple.quarantine "/Applications/Oyama's HRT Tracker.app"
```

The release workflow signs and notarizes automatically when these repository secrets are set (local builds can export the matching Apple environment variables too):

- `APPLE_CERTIFICATE` — base64 of the Developer ID Application `.p12`
- `APPLE_CERTIFICATE_PASSWORD`
- `APPLE_SIGNING_IDENTITY`
- `APPLE_ID`
- `APPLE_PASSWORD` — an app-specific password
- `APPLE_TEAM_ID`

Without them the release is ad-hoc signed and the release notes include the Gatekeeper instructions above.

## Windows MSI and NSIS `.exe`

### Requirements

- Windows 10/11 x64 host (practical builds need Windows; cross-compiling from Linux is not supported here).
- **Microsoft C++ Build Tools** with the **Desktop development with C++** workload, which includes MSVC and the Windows SDK. Install via Visual Studio Build Tools or Visual Studio Community.
- **WebView2 Runtime** (preinstalled on Windows 10/11; otherwise install the Evergreen Runtime).
- **Rust MSVC toolchain** via rustup, for example:
  ```powershell
  winget install Rustlang.Rustup
  rustup default stable-msvc
  ```
  Check with `rustup toolchain list`; the default host toolchain should be `stable-x86_64-pc-windows-msvc`.
- Node.js 22.23.4+, npm, Git.
- WiX and NSIS tooling: the Tauri CLI downloads/bundles what it needs on the first build, so allow network access. If your environment is offline, install the Tauri bundler tools manually first.

### Build in PowerShell

```powershell
npm ci

# MSI (default config bundle target)
$env:VITE_API_ORIGIN = "https://hrt.example.com"
npm run tauri:build

# NSIS .exe installer
npm run tauri:build -- --bundles nsis

# Both MSI and NSIS .exe
npm run tauri:build -- --bundles msi,nsis
```

Outputs:

- MSI: `src-tauri/target/release/bundle/msi/*.msi`
- NSIS: `src-tauri/target/release/bundle/nsis/*.exe`

Without `--target`, Tauri writes to `src-tauri/target/release/...`; if you pass a target, use `src-tauri/target/<target>/release/...`.

Unsigned installers trigger Microsoft SmartScreen's "Windows protected your PC" prompt; choose **More info → Run anyway** for personal builds. The current release workflow produces the MSI only and does not configure Windows code signing.

## Linux AppImage, deb, and rpm

### Requirements

Install the Tauri 2 system libraries for your distribution, then Rust stable via rustup and Node.js 22.23.4+.

**Debian / Ubuntu** (Debian 12 Bookworm / Ubuntu 24.04 Noble or newer; uses webkit2gtk 4.1):

```bash
sudo apt update
sudo apt install -y libwebkit2gtk-4.1-dev build-essential curl wget file \
  libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev \
  patchelf libfuse2
```

On Ubuntu 24.04 the FUSE 2 runtime package is named `libfuse2t64`; `libfuse2` is available on older releases. `patchelf` and FUSE are needed to bundle/run AppImages.

**Fedora:**

```bash
sudo dnf install -y webkit2gtk4.1-devel openssl-devel curl wget file \
  libappindicator-gtk3-devel librsvg2-devel patchelf
sudo dnf group install -y "C Development Tools and Libraries"
```

**Arch Linux:**

```bash
sudo pacman -S --needed webkit2gtk-4.1 base-devel curl wget file openssl \
  appmenu-gtk-module libappindicator-gtk3 librsvg xdotool patchelf
```

Rust and targets:

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y
source "$HOME/.cargo/env"
# No extra target is needed for the host architecture; the default stable toolchain is enough.
```

### Build

```bash
npm ci
VITE_API_ORIGIN=https://hrt.example.com npm run tauri:build -- --bundles appimage
# or several formats at once:
VITE_API_ORIGIN=https://hrt.example.com npm run tauri:build -- --bundles appimage,deb,rpm
```

Outputs (host target, default):

- AppImage: `src-tauri/target/release/bundle/appimage/*.AppImage`
- deb: `src-tauri/target/release/bundle/deb/*.deb`
- rpm: `src-tauri/target/release/bundle/rpm/*.rpm`

Notes:

- `tauri.conf.json` does not list these bundles by default, so pass `--bundles` as shown (or edit the config locally).
- AppImages need FUSE at runtime. If FUSE is unavailable, run with `./Your.AppImage --appimage-extract-and-run` (or install `libfuse2`/`libfuse2t64`).
- AppImages do not bundle glibc: build on the oldest distribution you need to support instead of a very new one.
- Build on the matching CPU architecture; AppImage tooling cannot cross-compile ARM binaries from an x86_64 host.
- The current release workflow has no Linux job; build locally and distribute the artifacts yourself.

## Android APK

Android is **not configured in this repository yet**: there is no `src-tauri/gen/android` project and `scripts/tauri.mjs` only handles `dev` and `build`. The release workflow does not build an APK. The steps below are the Tauri 2 path if you want to add it.

### Requirements

- **JDK 17** (`JAVA_HOME` set).
- **Android Studio** or the standalone Android SDK command-line tools, with:
  - Android SDK Platform (API 24 or newer),
  - Android SDK Platform-Tools,
  - Android SDK Build-Tools,
  - Android SDK Command-line Tools,
  - Android NDK (Side by side).
- `ANDROID_HOME` set to the SDK path (and `NDK_HOME` if your setup requires it).
- Rust targets:
  ```bash
  rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
  ```
- Node.js 22.23.4+, npm, Git.

### Build steps

```bash
npm ci
npm run tauri -- android init     # creates src-tauri/gen/android (commit or keep as needed)
npm run tauri -- android build --apk
```

The APK output is written under `src-tauri/gen/android/app/build/outputs/apk/` (the exact variant directory depends on the Tauri/Gradle template). Release signing uses a keystore configured in the generated Gradle project; see Tauri's Android signing documentation for your generated project.

**Remote API caveat:** the desktop CSP wrapper (`scripts/tauri.mjs`) does not have an Android mode yet. If the Android app should connect to a server, you must inject your `VITE_API_ORIGIN` into the CSP (pass Tauri a `--config` override with the origin added to `connect-src`, or extend the wrapper) and rebuild the frontend with `VITE_API_ORIGIN` set. Without that, local-first features still work inside the app, but sign-in, cloud backup, and share links cannot reach your server.

### Simpler Android alternatives

- Install the website as a **PWA**: open your HTTPS deployment in Chrome and use the install/add-to-home-screen option. No APK build is needed.
- Wrap your hosted HTTPS PWA as a **Trusted Web Activity** with [Bubblewrap](https://github.com/GoogleChromeLabs/bubblewrap) or Android Studio. This produces an APK/AAB and needs JDK + Android SDK, but not Rust or Tauri. Configure Digital Asset Links for the domain.

## Release CI behavior

`.github/workflows/release.yml` runs when a tag matching `v[0-9]+.[0-9]+.[0-9]+` is pushed:

1. `prepare` checks that the tag is on `main` and runs `python3 scripts/set_version.py --check "${TAG#v}"`, then drafts a GitHub release.
2. The desktop matrix builds:
   - **macOS** on `macos-15`: installs both `aarch64-apple-darwin` and `x86_64-apple-darwin`, runs `--target universal-apple-darwin`, uploads `src-tauri/target/universal-apple-darwin/release/bundle/dmg/*.dmg`.
   - **Windows** on `windows-latest`: builds the MSI, uploads `src-tauri/target/release/bundle/msi/*.msi`.
3. Builds require the repository variable `VITE_API_ORIGIN`; an empty value fails the job.
4. Optional Apple signing/notarization secrets are the `APPLE_*` variables listed above. Without them macOS artifacts are ad-hoc signed and the release notes explain Gatekeeper.
5. After both build jobs succeed, the release is published (no longer a draft).

There is no Linux or Android release job. The `docker-publish.yml` workflow separately validates PRs and publishes `linux/amd64` and `linux/arm64` container images to GHCR on `main`, version tags, and manual runs.

## Troubleshooting

| Problem                                     | Fix                                                                                                                                               |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `macOS is required` / `xcode-select` errors | Run `./package-macos.sh` on a Mac and install Xcode Command Line Tools with `xcode-select --install`.                                             |
| Missing Rust target during a Mac build      | `rustup target add aarch64-apple-darwin x86_64-apple-darwin` (or only the target for this Mac).                                                   |
| Gatekeeper blocks the DMG app               | Allow it once in System Settings → Privacy & Security → Open Anyway, or `xattr -dr com.apple.quarantine "/Applications/Oyama's HRT Tracker.app"`. |
| Windows build cannot find `cl.exe` / linker | Install Visual Studio Build Tools with **Desktop development with C++** and use the MSVC Rust toolchain.                                          |
| Windows NSIS build fails offline            | Let the Tauri CLI download NSIS/WiX on a networked build, or install the tools manually.                                                          |
| `webkit2gtk-4.1` not found                  | Use Debian 12/Ubuntu 24.04+ or the equivalent distro packages; Tauri 2 needs webkit2gtk 4.1, not 4.0.                                             |
| AppImage does not start                     | Install `libfuse2` (`libfuse2t64` on Ubuntu 24.04) or run `./app.AppImage --appimage-extract-and-run`.                                            |
| `VITE_API_ORIGIN must be ...`               | Use a bare `http(s)://host[:port]` origin, no path, query, fragment, or credentials.                                                              |
| Version check fails                         | Do not bump versions in a PR; run `python3 scripts/set_version.py --check` and make all version files match.                                      |
| `npm ci` fails on an old Node               | Install Node.js 22.23.4+ and rerun `npm ci`.                                                                                                      |
| Android Gradle/SDK errors                   | Verify `JAVA_HOME` is JDK 17, `ANDROID_HOME` points to the SDK, the NDK is installed side-by-side, and the required Rust targets are present.     |
