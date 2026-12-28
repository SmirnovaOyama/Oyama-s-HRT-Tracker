# Security researchers

This page is for people testing the tracker: code review, a local lab, or a
permission-matrix exercise. It tells you which code to use, what was recently
fixed, and how to test without touching real data.

## Which version to use

Use the **latest commit on `main`**, not the release tag. Security fixes land on
`main` first. Check `git log -1` for the current commit and read `git log` and
`docs/CHANGELOG.md` before you start so you know what is new. The latest release is
`v1.6.0` (2026-12-07; rc10 was the final candidate). It includes the November
security work — WebAuthn user verification, step-up for credential changes and
account deletion, HRT device revocation, the global storage budget,
encrypted-only share links, revocable admin sessions, and the remaining audit
fixes — plus the post-quantum migration and Tor/I2P compatibility work (#357):
versioned envelope v2 and optional hybrid ML-DSA-65 `hrt/1` device
authentication. It follows `v1.5.3` (2026-10-31), the `TRUSTED_IP_SOURCE`
default-to-`none` security release, which built on `v1.5.2` (2026-10-30) and its
share decompression cap, Docker runtime hardening, and dependency refresh. The
VPS-native unit and proxy example in [Deployment-VPS](Deployment-VPS) apply the
same switches and block `/cdn-cgi/*`; apply those lines if your unit predates
them.

`main` may now carry unreleased post-1.6.0 changes after the release tag. Do not
deploy `main` to production to pick up an unreleased fix; wait for the next
published stable tag.

Recent security-relevant changes:

| Date       | Change            | Why it matters                                                                                                                                                                      |
| ---------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-25 | #403 (unreleased) | Dose reminders: anonymous `reminder_devices` stores push endpoint, key hash and times, with no account link or health data; payload-free Web Push (`migrations/0021_reminders.sql`) |
| 2026-12-22 | #402 (unreleased) | Hardens passkey flows and refreshes vulnerable development dependencies                                                                                                             |
| 2026-12-20 | #396 (unreleased) | A passkey can confirm password changes, passkey changes, new backup codes, authenticator enrolment, account deletion, and new-device approval; backup codes still work              |
| 2026-12-16 | #361 (unreleased) | Closes remaining security review gaps                                                                                                                                               |
| 2026-12-16 | #377 (unreleased) | Patches vulnerable npm and Rust lockfile packages                                                                                                                                   |
| 2026-12-07 | `v1.6.0`          | Latest release; carries the November security fixes and the rc9 post-quantum/Tor/I2P work                                                                                           |
| 2026-12-06 | #357              | Versioned envelope v2, optional hybrid ML-DSA-65 device auth, Tor/I2P compatibility, scoped-state persistence fix                                                                   |
| 2026-11-18 | `766e3cb` (#322)  | Remaining audit fixes: one-time WebAuthn challenge storage (migration 0019), local health-data cleanup and related hardening                                                        |
| 2026-11-17 | #321              | Plaintext share path removed, deletion needs step-up, admin sessions revocable and destructive writes re-authenticated                                                              |
| 2026-11-08 | #292              | MFA/passkey/recovery/password step-up, device revocation deletes the paired session, global storage budget                                                                          |
| 2026-10-31 | `v1.5.3`          | Previous release; `TRUSTED_IP_SOURCE` defaults to `none`, Docker writes `none`, unknown values fail closed                                                                          |
| 2026-10-30 | `v1.5.2`          | Share-link decompression cap, Docker Local Explorer disabled, dependency refresh                                                                                                    |
| 2026-10-28 | `v1.5.1`          | Earlier release; contains the two Low-severity fixes from 2026-10-22                                                                                                                |
| 2026-10-22 | `40233a3` (#152)  | `alg:none` JWTs now return 401 instead of 500; private session/2FA/passkey responses now send `Cache-Control: no-store`                                                             |
| 2026-10-22 | `2f5fd93` (#151)  | Wiki and deployment documentation                                                                                                                                                   |
| 2026-10-21 | Tools #3          | Tools wiki and 0.1.1 release engineering                                                                                                                                            |
| 2026-10-14 | `v1.5.0`          | Earlier release; predates the two Low-severity fixes above                                                                                                                          |

The latest release, `v1.6.0`, includes the security fixes previously described
as unreleased on `main` and builds on the `v1.5.3` IP-source default and the
`v1.5.2` share and Docker mitigations. `v1.5.3` is the previous release. Do not
deploy `main` or an rc tag to production just to pick up an unreleased fix.

## Scope

In scope:

- the web app and PWA (`src/`), the Worker and its API (`src/server/worker.ts`,
  `src/server/routes/`, `src/server/toolApi.ts`, `src/server/contentStore.ts`, `src/server/f2f.ts`,
  `src/server/reminders.ts`, `src/server/storageBudget.ts`), D1/R2 access,
  auth, sessions, shares, content, avatars, 2FA, passkeys, dose-reminder
  subscriptions, and admin routes;
- the Docker deployment and `hrt-server/` raw transport when enabled;
- the desktop wrapper (`src-tauri/`) where it handles URLs or files.

Out of scope:

- Cloudflare's own infrastructure and third-party hosting;
- denial of service, load testing, and brute force against a live instance;
- social engineering, physical access, and supply-chain attacks on npm,
  Cloudflare, or GitHub;
- data you do not own.

## Safe local lab

Run the app on loopback only. Never point a scanner at a public instance and
never use real medical data.

```bash
git clone https://github.com/fantuanmtf/Transgender-HRT-Tracker.git
cd Transgender-HRT-Tracker
git checkout main

cp docker/env.example .env
printf 'JWT_SECRET=%s\n' "$(openssl rand -base64 48)" >> .env
mkdir -p data && sudo chown 1000:1000 data
docker compose up -d --build
# http://127.0.0.1:8787
```

The Compose file publishes `127.0.0.1:8787`, and the container's inner Worker
should bind `127.0.0.1` as well (`BIND_HOST=127.0.0.1`). For a completely
throwaway environment, use a dedicated Compose project name and a dedicated
volume, then remove them with `docker compose down -v` when finished. See
[Local-Tool](Local-Tool).

Create two normal accounts in the local instance and use synthetic data. Test
resource ownership with both accounts before testing admin behavior. If you
need an admin account, set `ADMIN_USERNAME` and `ADMIN_PASSWORD` in the local
`.env`; never use a real administrator credential.

## What the 2026-10-22 audit covered

The audit used two local accounts, a permission matrix, and the twelve
categories in the project's test plan: authentication/access control, business
logic, API security, input/injection, configuration disclosure, session and
recovery, mass assignment, legacy/version differences, state machine, SSRF,
cache identity isolation, and error handling.

Results: no Critical or High findings. Two Low findings were reproduced and
fixed:

- **F1** — an `alg:none` JWT caused a 500 from the JWT library instead of a 401. Fixed in `0160cd2`; regression test `tests/workerHardening.test.ts`.
- **F2** — `GET /api/user/sessions`, `/api/user/2fa/status`, and
  `/api/user/passkeys` lacked cache headers. Fixed in `fe2c01d`; regression
  test `tests/privateCacheHeaders.test.ts`.

Not applicable, with evidence: SSRF (no user-controlled outbound fetch), SQL
injection (bound parameters or fixed fragments), and terminal escape injection
in the CLI (imported routes are allowlisted; free-form template names are never
printed). Email/phone recovery flows do not exist. The full matrix and evidence
are in the audit report; this page is a summary, not a claim of exhaustive
coverage.

## Later audit and hardening (November 2026)

A second, owner-authorized audit in November 2026 found one High and two Medium
issues. All three, and the follow-up items below, shipped in `v1.6.0`
(2026-12-07):

- **H-1, legacy plaintext shares.** The share API still accepted and live-synced
  plaintext snapshots. It now rejects plaintext create and live-update requests,
  refuses and scrubs any remaining `encrypted = 0` row at access time, and
  migration `0018_purge_plaintext_shares.sql` expires and blanks old rows.
  Regression tests: `tests/shareEncryptionRequired.test.ts`.
- **M-3, password-only deletion.** A passkey-only account could be deleted with
  only the account password. Deletion now uses the same step-up check as other
  credential changes: a second factor is required, and an account with no second
  factor still deletes with the password. In `v1.6.0` a passkey-only account
  had to use a backup code; unreleased #396 lets its passkey confirm deletion
  as well. Regression tests: `tests/stepUp.test.ts`.
- **M-4, non-revocable admin session.** Admin login now creates a revocable
  session, and destructive admin writes require a short-lived, session-bound
  `X-Admin-Reauth` token obtained by re-entering the admin password. Regression
  tests include `tests/toolInterface.test.ts`.

Also shipped in `v1.6.0`: MFA and passkey step-up, device revocation that
deletes the paired session and binds the token to the device fingerprint and
tool API, and the global storage budget (`tests/storageBudget.test.ts`,
`tests/hrtPairing.test.ts`). The remaining audit fixes merged as commit
`766e3cb` (#322) and shipped in `v1.6.0`; they include one-time WebAuthn
challenge storage (migration `0019_webauthn_challenges.sql`) and local
health-data cleanup. The same release carries the rc9 post-quantum transition
(#357): versioned envelope v2 for cloud backups and export files, optional
hybrid ML-DSA-65 `hrt/1` device authentication, and Tor/I2P compatibility. It
does not replace AES-256-GCM/PBKDF2, passkeys, OpenPGP, or the TLS certificate
PKI, and Tor/I2P transport is not post-quantum; see
`docs/hrt-protocol/PQ_MIGRATION.md`.

## Rules

- Test only systems you own or have written permission to test.
- Do not modify or delete real user data. Use a throwaway local volume.
- Do not run denial-of-service or high-volume scans.
- Stop if a tool tries to contact a host other than your loopback lab.
- If you find a vulnerability, report it privately; do not open a public issue
  with exploit details.

## Reporting

Use the repository's private advisory form:
<https://github.com/fantuanmtf/Transgender-HRT-Tracker/security/advisories/new>.
The policy in `SECURITY.md` promises an acknowledgement within 7 days and
accepts reports in English or Chinese. Include the commit, prerequisites,
request/response evidence, impact, and a minimal reproduction. See
[Security-Reporting](Security-Reporting) for severity-specific report templates,
and [Security](Security) for self-hosting hardening and the disclosure policy.

## Related pages

- [Architecture](Architecture) — components, request flow, trust boundaries
- [Developers](Developers) — local setup and API conventions
- [Local-Tool](Local-Tool) — loopback-only container setup
- [Security](Security) — operator hardening and reporting
