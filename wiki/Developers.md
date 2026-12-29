# Developers

This page is the fast path for working on the code. It assumes you have read
`.github/CONTRIBUTING.md` and `SECURITY.md` in the repository.

## Local setup

Requirements: Node.js 22.23.4+, npm, and a C toolchain only if you build the desktop
app.

```bash
git clone https://github.com/fantuanmtf/Transgender-HRT-Tracker.git
cd Transgender-HRT-Tracker
npm install

# Worker secrets for local development
printf 'JWT_SECRET=%s\n' "$(openssl rand -base64 48)" > .dev.vars

# Local D1 schema
npm run wrangler:migrate:local

# Terminal 1: Worker on http://127.0.0.1:8787
npm run wrangler:dev

# Terminal 2: Vite on http://127.0.0.1:3000 (proxies /api to :8787)
npm run dev
```

`npm run wrangler:dev` builds the app and then starts Wrangler's local runtime.
`npm run dev` alone expects a Worker on port 8787. Do not commit `.dev.vars`.

Checks:

```bash
npx tsc --noEmit
npm run lint
npm run format:check
node scripts/checkTestPrerequisites.mjs
npm test              # vitest
npm run build
npm run size          # entry and precache budgets
npm run test:e2e      # Playwright; starts its own Worker on :8787 by default
```

The Playwright config starts its own Worker and Vite; set `E2E_API_PORT=8788`
if another process owns 8787. For a custom local setup, use a separate config
with `baseURL` pointed at your port and no `webServer`, as described in
`.github/CONTRIBUTING.md`.

## Repository layout

| Path                      | Contents                                                                                     |
| ------------------------- | -------------------------------------------------------------------------------------------- |
| `src/`                    | React app, pages, app shell, hooks, services, i18n, model                                    |
| `src/app/`                | App shell: providers, data/navigation wiring, view switch, guards                            |
| `src/domain/`             | Pharmacokinetic model, calibration, simulation                                               |
| `src/pages/admin/`        | Admin page split into focused panels                                                         |
| `src/i18n/locales/`       | One module per language (nine locales)                                                       |
| `src/routes/`             | Lazy page imports and retry wrapper                                                          |
| `src/server/worker.ts`    | Worker entry: assets, middleware, auth gate, rate limits, dispatch                           |
| `src/server/routes/`      | Route handlers for public, auth, user, shares, content, and admin APIs                       |
| `src/server/reminders.ts` | Anonymous reminder subscriptions and scheduled Web Push sender                               |
| `src/server/toolApi.ts`   | Tool-scoped snapshot, version, and login endpoints                                           |
| `hrt-server/`             | Optional raw `hrt/1` TLS adapter (Node 22)                                                   |
| `src-tauri/`              | Tauri 2.x desktop wrapper                                                                    |
| `migrations/`             | D1 schema, `0000`–`0022`                                                                     |
| `tests/`                  | Vitest and Worker unit tests                                                                 |
| `e2e/`                    | Playwright specs and the local Worker launcher                                               |
| `docker/`                 | Entrypoint, reconcile script, container image support, `reminders-sw.js`                     |
| `scripts/`                | Version sync, deployment preflight/install, reminder keys, PK validation, size, wiki publish |
| `wiki/`                   | Source for this wiki; published by `scripts/publish-wiki.sh`                                 |

See [Architecture](Architecture) for the component and request-flow view.

## API conventions

- JSON request and response bodies; UTF-8.
- Authenticated requests use `Authorization: Bearer <token>`.
- Errors are `{ "code": "...", "message": "..." }` with a meaningful HTTP
  status: `400` invalid input, `401` missing/invalid session, `403` forbidden,
  `404` not found, `409` conflict, `410` expired share, `413` too large,
  `429` rate limited (with `Retry-After`), `500` internal, `503` misconfigured.
- Sensitive state-changing requests are rate-limited. If a rate-limit binding
  is missing, the Worker logs once and uses a per-isolate in-memory limiter; if
  `binding.limit()` throws, the request is denied. These counters are not a
  replacement for proxy connection limits or authorization checks.
- A sensitive account change returns `403 STEP_UP_REQUIRED` when the account
  has a second factor and the request did not include it, and
  `401 TWO_FACTOR_INVALID` when the code is wrong. Admin writes return
  `403 ADMIN_REAUTH_REQUIRED` until the caller exchanges the admin password for
  an `X-Admin-Reauth` token at `/api/admin/reauth`.
- Private responses set `Cache-Control: no-store`; public assets and avatars
  are cacheable.

Route groups:

| Group     | Examples                                                                                                                                                  | Auth                                                             |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Public    | `/api/notice`, `/api/transparency`, `/api/hrt/capability`, `/api/donation/invoice`, `/api/donation/webhook`, `/api/tool/v1/version`, `/api/shares/access` | None; webhook requires its key                                   |
| Account   | `/api/register`, `/api/login`, `/api/tool/v1/login`                                                                                                       | None, rate-limited                                               |
| User      | `/api/user/profile`, `/api/user/password`, `/api/user/sessions`, `/api/user/2fa/*`, `/api/user/passkeys*`                                                 | Bearer session; sensitive changes need the current second factor |
| Shares    | `/api/shares`, `/api/shares/live`, `/api/shares/keys`                                                                                                     | Owner session; `/api/shares/access` is public                    |
| Content   | `/api/content`                                                                                                                                            | Owner session                                                    |
| Admin     | `/api/admin/users`, `/api/admin/storage`, `/api/admin/users/:id/*`                                                                                        | Admin role; non-GET also needs `X-Admin-Reauth`                  |
| Reminders | `GET`/`PUT`/`DELETE /api/reminders`                                                                                                                       | None; anonymous push subscription and times, rate-limited        |
| Tool      | `/api/tool/v1/hrt/*`, `/api/tool/v1/f2f/*`                                                                                                                | Tool session or F2F-scoped token                                 |

The full route inventory is in `src/server/worker.ts` dispatch plus `src/server/routes/`;
the tool subset is in `src/server/toolApi.ts`.

## Calling the API locally

```bash
# Public
curl -s http://127.0.0.1:8787/api/notice

# Create a throwaway account (local only)
curl -s -X POST http://127.0.0.1:8787/api/register \
  -H 'Content-Type: application/json' \
  -d '{"username":"dev-user","password":"CorrectHorse-Dev-2026!7"}'

# Use the returned token
curl -s http://127.0.0.1:8787/api/user/sessions \
  -H "Authorization: Bearer $TOKEN"

# List your shares
curl -s http://127.0.0.1:8787/api/shares \
  -H "Authorization: Bearer $TOKEN"
```

Use synthetic data. The local Worker writes to a local D1 database, but a
mistake should never be able to touch a real account.

## The raw `hrt/1` transport

`hrt-server/` is an optional Node process that accepts TLS 1.3 connections with
ALPN `hrt/1`. Each frame is a four-byte big-endian length followed by JSON,
capped at 24 MiB. The adapter verifies device ECDSA signatures, checks the
device certificate fingerprint, and only forwards an allowlist of
`/api/tool/v1/*` routes to the Worker over loopback. It supports the `pair.*`
flow and `ping`; everything else is rejected.

It is disabled by default. To run it, provide a certificate, key, and service
token (all mode 600), set `HRT_RAW_ENABLED=1`, and keep the raw port away from
the public internet unless you have reviewed the exposure. The Docker image
starts it only when enabled and exits if it dies. Cloudflare Workers cannot
accept a raw TLS connection; use the HTTPS API there.

The CLI's side of the protocol is documented in the HRT Tracker Tools wiki
(an independent repository that was not renamed):
[Architecture and Protocols](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker-Tools/wiki/Architecture-and-Protocols).

## Tests and CI

- `npm test` runs Vitest, including the Worker unit tests.
- `npm run test:e2e` runs Playwright; the default config starts a Worker on
  port 8787 and Vite on port 3000.
- CI runs version checks, ESLint, Prettier, TypeScript, the security test
  prerequisites, Vitest, the production build, `npm run size`, and Playwright
  E2E. Separate workflows cover CodeQL, dependency audit, desktop builds,
  Docker publishing, and releases. All checks must be green before merge.
- For a security-sensitive change (auth, crypto, tokens, raw transport), ask a
  maintainer before pushing a design; see [Security](Security).

## Release and deployment

The latest release is `v1.6.0` (2026-12-07). Production deployments use that
tag, not `main`; `main` may carry unreleased post-1.6.0 changes. A release is
built from a tag, checked by CI, and published; unreleased commits may contain
incomplete features. See
[Deployment](Deployment) for the three supported deployment paths and
[AI-Contributors](AI-Contributors) for the commit checklist.
