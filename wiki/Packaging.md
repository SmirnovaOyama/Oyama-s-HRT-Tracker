# Packaging desktop apps

The desktop clients are [Tauri 2](https://tauri.app/) shells around the same
web build as the hosted app. The complete bilingual reference, including every
dependency command, signing note, output path, and troubleshooting entry, is
[`docs/PACKAGING.md`](../docs/PACKAGING.md) and
[`docs/PACKAGING.zh-CN.md`](../docs/PACKAGING.zh-CN.md).

## Target matrix

| Target                   | Host required       | Main dependencies                                                      | Command                                           | Output                                                |
| ------------------------ | ------------------- | ---------------------------------------------------------------------- | ------------------------------------------------- | ----------------------------------------------------- |
| macOS DMG                | macOS               | Xcode Command Line Tools, Node.js 22.23.4+, Rust + Apple targets       | `./package-macos.sh` or `npm run tauri:build`     | `src-tauri/target/<target>/release/bundle/dmg/*.dmg`  |
| Windows MSI              | Windows             | VS Build Tools C++/MSVC + Windows SDK, WebView2, Rust MSVC, Node.js 22 | `npm run tauri:build`                             | `src-tauri/target/release/bundle/msi/*.msi`           |
| Windows NSIS `.exe`      | Windows             | Same as MSI, plus WiX/NSIS downloaded by Tauri CLI                     | `npm run tauri:build -- --bundles nsis`           | `src-tauri/target/release/bundle/nsis/*.exe`          |
| Linux AppImage           | Linux               | WebKitGTK 4.1, build tools, Rust, Node.js 22, `patchelf`, FUSE to run  | `npm run tauri:build -- --bundles appimage`       | `src-tauri/target/release/bundle/appimage/*.AppImage` |
| Linux deb / rpm          | Linux               | Same as AppImage, plus distro package tools                            | `npm run tauri:build -- --bundles deb,rpm`        | `src-tauri/target/release/bundle/{deb,rpm}/`          |
| Android APK (not set up) | Linux/macOS/Windows | JDK 17, Android SDK/NDK, Rust Android targets, Android Studio          | `npm run tauri -- android build --apk` after init | `src-tauri/gen/android/app/build/outputs/apk/`        |

`src-tauri/tauri.conf.json` lists `["dmg", "app", "msi"]`, so Linux and NSIS
bundles need the `--bundles` override shown above (or a config edit).

## macOS DMG script

`./package-macos.sh` checks the environment **before** installing packages or
building. It verifies macOS, Xcode Command Line Tools (`xcode-select -p`),
Node.js 22.23.4+, npm, `rustup`/`cargo`/`rustc`, the Rust target for the host
architecture (or both `aarch64-apple-darwin` and `x86_64-apple-darwin` with
`--universal`), the project files, and the `--api-origin` value if supplied.
If anything is missing it prints the remediation command, lists every failure,
and exits non-zero without touching the build.

```bash
./package-macos.sh --check                 # preflight only
./package-macos.sh                         # local-first DMG for the host archive
./package-macos.sh --api-origin https://hrt.example.com
./package-macos.sh --universal --api-origin https://hrt.example.com
```

Options: `--check`, `--universal`, `--api-origin URL` (or `VITE_API_ORIGIN`),
`--skip-install` (skip `npm ci`), `-h`/`--help`. Without `VITE_API_ORIGIN` the
app still works local-first, but sign-in, cloud backups, share links, and other
server features cannot connect. The script builds with Tauri's ad-hoc macOS
signing, so Gatekeeper warns on another Mac; see
[`docs/PACKAGING.md`](../docs/PACKAGING.md#macos-gatekeeper-and-signing) for
signing/notarization variables and the `xattr -dr com.apple.quarantine` note.

## Common rules

- `VITE_API_ORIGIN` must be a bare HTTP(S) origin (for example
  `https://hrt.example.com`), with no path, query, credentials, or fragment.
  Desktop webviews do not share the hosted page's origin, so relative `/api`
  calls need this value at build time.
- Node.js 22.23.4+ is the repository baseline. Rust is needed only for desktop
  builds, not for the Docker deployment.
- The release workflow (`.github/workflows/release.yml`) builds only the macOS
  universal DMG and Windows MSI for version tags. It needs the repository
  variable `VITE_API_ORIGIN`; optional `APPLE_*` secrets enable signing and
  notarization. There are no Linux or Android release jobs yet.
- Android is not configured in this repository (`src-tauri/gen/android` is
  absent). The packaging guide gives the full Tauri Android setup, the remote
  API CSP caveat, and PWA/Trusted Web Activity alternatives.

## Related pages

- [Deployment](Deployment) — server and container deployment paths
- [Deployment-Local](Deployment-Local) — development setup
- [Dependencies](Dependencies) — runtime and build dependencies
- [docs/DEPLOYMENT.md](../docs/DEPLOYMENT.md) — deployment quick start
