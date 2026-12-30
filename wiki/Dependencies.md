# Dependencies

This page lists what the tracker uses directly and why. It is an overview, not
a lockfile: the exact resolved versions are in `package-lock.json`,
`src-tauri/Cargo.lock`, and the Docker/Workers build logs. Ranges below match
`package.json` at version 1.6.0.

## Runtime libraries

| Package               | Version   | Used for                                                 |
| --------------------- | --------- | -------------------------------------------------------- |
| `react`, `react-dom`  | `^18.3.1` | The interface                                            |
| `@noble/ciphers`      | `^2.4.0`  | Symmetric primitives behind encrypted backups and shares |
| `@noble/hashes`       | `^2.4.0`  | Hash primitives used by the crypto code                  |
| `@noble/post-quantum` | `^0.7.1`  | ML-DSA-65 signatures in the hrt/1 raw adapter and tests  |
| `fflate`              | `^0.8.3`  | On-demand gzip fallback for browsers without streams     |
| `bcryptjs`            | `^3.0.3`  | Password hashing in the Worker                           |
| `jose`                | `^6.2.14` | JWT signing and verification for sessions                |
| `openpgp`             | `^6.3.2`  | F2F keyrings and escrow operations in the browser        |
| `qrcode.react`        | `^4.1.0`  | Pairing QR codes                                         |
| `jspdf`               | `^4.1.0`  | PDF export                                               |
| `jspdf-autotable`     | `^5.0.9`  | Tables in the PDF export                                 |
| `react-easy-crop`     | `^5.5.7`  | Avatar cropping                                          |
| `uuid`                | `^11.1.1` | Client-side identifiers                                  |
| `framer-motion`       | `^14.9.1` | Page and reading transitions                             |
| `katex`               | `^0.19.1` | Model formulas in the explanation and PK pages           |
| `mermaid`             | `^12.3.0` | Diagrams in the OpSec guide, loaded only on that page    |

The cryptography is deliberately split: the browser holds the health-data keys
and does the encryption; the Worker stores ciphertext and verifies sessions.
The raw `hrt://` adapter verifies ML-DSA-65 public keys for device
authentication but never receives a health-data key. The server never needs a
library that can decrypt a backup.

## Build and test tools

| Package                                                                             | Version                                                | Used for                                |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------ | --------------------------------------- |
| `typescript`                                                                        | `~5.8.2`                                               | Type checking                           |
| `vite`                                                                              | `^6.4.6`                                               | Development server and production build |
| `@vitejs/plugin-react`                                                              | `^5.2.0`                                               | React support in Vite                   |
| `vite-plugin-pwa`                                                                   | `^1.3.0`                                               | Manifest and service worker             |
| `tailwindcss`, `@tailwindcss/postcss`, `postcss`                                    | `^4.3.3`, `^4.3.3`, `^8.5.32`                          | Styling                                 |
| `vitest`                                                                            | `^4.1.12`                                              | Unit tests                              |
| `@playwright/test`                                                                  | `^1.64.1`                                              | End-to-end tests                        |
| `wrangler`                                                                          | `^4.155.0`                                             | Local Worker, D1/R2, migrations, deploy |
| `@cloudflare/workers-types`                                                         | `^5.20261029.1`                                        | Worker API types                        |
| `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `globals` | `^10.13.0`, `^10.0.1`, `^8.72.1`, `^7.1.1`, `^17.13.0` | Linting                                 |
| `prettier`                                                                          | `^3.9.10`                                              | Formatting                              |
| `@tauri-apps/cli`                                                                   | `^2`                                                   | Desktop build                           |
| `@types/node`, `@types/react`, `@types/react-dom`                                   | `^22.20.5`, `^18.3.31`, `^18.3.7`                      | Type definitions                        |

## Desktop

`src-tauri/Cargo.toml` depends on `tauri ^2` and `tauri-build ^2` at build
time. The lockfile resolves Tauri 2.12.7, above the 2.0–2.11.0 range of
CVE-2026-42184 (`is_local_url()` origin confusion). The release profile uses
LTO, strips symbols, and builds one codegen unit. Treat Tauri upgrades as
reviewed dependency changes, not automatic major bumps.

## Security baseline

- **Node.js 22.23.4+.** The Dockerfile pins 22.23.4, the 2026-10-21 security
  update for CVE-2026-111497 (Brotli decoder RCE), CVE-2026-105482
  (`dns.resolve` NUL truncation) and CVE-2026-106069 (TLS hostname bypass).
  GitHub Actions uses `node-version: 22`, which resolves to the latest 22.x
  release. Do not use an older Node 22 patch locally or in deployment.
- **nginx is not bundled.** If an operator puts nginx in front, use 1.30.6+ or
  1.31.7+ for the October 2026 advisories; see
  [Deployment-VPS](Deployment-VPS#tls-reverse-proxy).
- **`npm audit --omit=dev` is clean.** Development-only audit findings are
  still fixed promptly; `vitest` is kept at 4.1.12 or later.
- **Rust lockfile audited.** The dependency-audit workflow runs
  `cargo audit` for `src-tauri/Cargo.lock`; `tests/rustDependencies.test.ts`
  keeps the fixed floors from regressing. The desktop wrapper resolves Tauri
  2.12.7 and `tauri-build` 2.7.6.

## Platform services

| Service                   | Role                                          | Required?                                |
| ------------------------- | --------------------------------------------- | ---------------------------------------- |
| Cloudflare Workers        | Runs the Worker and serves the app            | For the serverless deployment            |
| Cloudflare D1             | Accounts, sessions, encrypted backups, shares | For the serverless deployment            |
| Cloudflare R2             | Avatars                                       | For the serverless deployment            |
| Docker / Docker Compose   | Runs the same Worker locally in a container   | For the container deployment             |
| GitHub Container Registry | Published images                              | Optional; the package is private for now |
| npm                       | JavaScript dependencies                       | Build time                               |
| Rust / Cargo              | Desktop app                                   | Only for the desktop build               |

There is no external database, queue, cache, or third-party analytics service
in the request path. The app does not call a remote model; concentration
estimates run in the browser.

## Update policy

- **Dependabot** checks npm, Cargo, GitHub Actions, and Docker weekly, with a
  seven-day cooldown so a compromised or broken release can be withdrawn before
  it lands. Minor and patch updates are grouped into one pull request per
  ecosystem; Tauri and React majors are excluded and handled by hand.
- **CodeQL** runs on the repository; the Docker publish workflow builds for
  `linux/amd64` and `linux/arm64`.
- The Worker, the desktop app, and the Docker image share the version in
  `package.json` / `src-tauri/Cargo.toml`; `scripts/set_version.py` keeps them
  in step.
- PK validation helpers live in `scripts/`: `npm run validate:pk`,
  `npm run stress:pk`, and `npm run crossval:pk`. Web Push keys for dose
  reminders are generated once with `npm run reminders:keys`.

## Attribution and licence

The concentration model is based on
[LaoZhong-Mihari/HRT-Recorder-PKcomponent-Test](https://github.com/LaoZhong-Mihari/HRT-Recorder-PKcomponent-Test).
Keep that credit visible if you deploy the app publicly. The project is MIT
licensed; see `LICENSE` in the repository.
