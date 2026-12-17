# AI and contributor commit rules

This page is the checklist for anyone — human or AI — proposing a change to
the tracker. The repository rules in `.github/CONTRIBUTING.md`, `SECURITY.md`, and
`CODE_OF_CONDUCT.md` take precedence; this is the short operational version.

## Before you start

- Read `.github/CONTRIBUTING.md`, `SECURITY.md`, and the relevant page in this wiki.
- Work on a branch or a throwaway worktree. Do not develop directly on `main`.
- Do not read, copy, or commit the maintainer's real `.dev.vars`, `.env`,
  tokens, keys, databases, or medical data.
- Do not touch unrelated worktrees, untracked files, or another person's
  changes. If a file is unfamiliar, inspect it before editing.
- For a security-sensitive change (auth, JWT, crypto, raw transport, rate
  limits, admin), describe the design and ask a maintainer before writing code.

## Never commit

| Do not commit                                                 | Why                                            |
| ------------------------------------------------------------- | ---------------------------------------------- |
| `.dev.vars`, `.env`, any secret or token                      | Credentials; `.gitignore` is not a guarantee   |
| `data/`, D1 files, uploads, real or synthetic medical records | Private data; use a throwaway volume           |
| `dist/`, `node_modules/`, build outputs, binaries             | Generated; CI and releases build them          |
| `.playwright-mcp/`, screenshots, traces, test downloads       | Local test artifacts                           |
| Logs with request bodies, tokens, or user identifiers         | They leak credentials and data                 |
| A `main` deployment or a rebuild of a release tag             | Production must be reproducible from a release |

If you are not sure whether a file is generated, check `.gitignore` and ask
before adding it.

## Workflow

1. Branch from the current `main`: `feat/<topic>`, `fix/<topic>`, or
   `docs/<topic>`.
2. Keep the change small and focused. Do not refactor unrelated code.
3. Add or update tests for behavior changes. Write the failing test first.
4. Update `docs/CHANGELOG.md` for user-visible changes and the `wiki/` source for
   documentation changes.
5. Run the checks listed below and read the output.
6. Commit with a clear message (`feat:`, `fix:`, `docs:`, `test:`,
   `refactor:`, `chore:`), then push the branch and open a pull request.
7. Wait for CI. Fix failures. Do not bypass required checks or admin-merge
   without a maintainer's explicit approval.

Never force-push a shared branch, rewrite published history, or merge your own
security-sensitive change without review.

## Checks

Frontend and Worker:

```bash
npx tsc --noEmit
npm run lint
npm run format:check
npm test
npm run build
npm run size
```

`npm run size` checks the entry bundle and the install precache against the
budgets in `scripts/bundle-size.mjs`. Run it after every production build; a
route that is accidentally pulled back into the app shell fails the check.
Run `npm run test:e2e` when the change affects a user flow or the API. It needs
the built app and a free local port; set `E2E_API_PORT=8788` if 8787 is busy.

Native tool sources are not in this repository at HEAD (`tools/` does not
exist). If a change adds them, use the tool's own README for its build and test
commands.

Run the cross-build or sanitizer job when the change affects platform code.
If a check cannot run in your environment, say so in the pull request; do not
claim it passed.

## Version policy

- Production deployments use the latest published stable tag (`v1.6.0`,
  2026-12-07), never `main` and never an rc tag. `main` may carry unreleased
  post-1.6.0 changes; do not deploy it.
- Security researchers use the latest commit; say which commit you tested.
- A release is built from a tag, with CI, and published. Do not retag or move a
  release.
- Version bumps keep all six version fields in sync (`package.json`, both
  `version` fields in `package-lock.json`, `src-tauri/tauri.conf.json`,
  `src-tauri/Cargo.toml`, and the app package in `src-tauri/Cargo.lock`), then
  run `python3 scripts/set_version.py --check`. In `--update` mode that script
  only accepts `X.Y.Z`, and `.github/workflows/release.yml` only matches
  `vX.Y.Z` tags; do not pass an rc-style string to `--update` or widen the
  stable release tag pattern.

## 1.6 release-candidate rules (historical)

The 1.6 line shipped as `v1.6.0` on 2026-12-07 (rc10 was the final candidate).
The rc branch, checkpoints, and tags are 1.6-cycle artifacts; new work branches
from `main`.

- `release/1.6-rc` was the beta line and was allowed to be unstable. During the
  cycle `main` was synced into the rc branch in small steps; the rc branch was
  not merged back to `main` except for the explicitly agreed rc10 final
  integration. The final release was a separate, explicitly agreed event and
  was never automatic.
- rc1 was audit-only: it produced evidence and a ranked findings file at
  `docs/superpowers/2026-11-27-1.6-rc1-audit.md`; nothing was fixed in rc1.
- rc2 – rc5 were the fix windows for technical debt, AI-generated cruft, and
  security findings. rc6–rc9 delivered the HRT guide, local diagnostics,
  donation-card redesign, and the post-quantum transition. rc10 was the final
  review and was released as `1.6.0`.
- The rc stages were tags (`v1.6-rc1` … `v1.6-rc10`) on `release/1.6-rc`, not
  ten branches; `release/1.6-rc5.5` and `release/1.6-rc8.5` were checkpoint
  branches off that rc line. Those tags deliberately did not match the release
  workflow, so they did not publish. RC version bumps were manual across the six
  version fields, followed by `python3 scripts/set_version.py --check`.
- Never deploy an rc branch or rc tag to a production instance; deployments pin
  the latest published stable tag (`v1.6.0` today).
- The maintainer's untracked `.planning/`, `.playwright-mcp/`, and
  `docs/superpowers/plans|specs/` files are off limits; a root checkout with
  those directories may fail `format:check`, so prefer an isolated worktree.

## Documentation and the wiki

The wiki source lives in `wiki/` in the repository. Edit it there, run
`scripts/publish-wiki.sh --check` (and `--dry-run` when useful), then publish
from an updated `main` checkout. Do not edit the GitHub wiki UI directly; the
next publish would overwrite it. The same rule applies to the Tools wiki.

## AI-specific rules

- Use a throwaway worktree for experiments and delete it when finished.
- Test against `127.0.0.1` only. Stop if a browser or tool tries to contact any
  other host.
- Do not scan, fuzz, or load-test a public instance.
- Do not run destructive commands, delete data, rotate keys, or change
  repository settings without explicit permission.
- State exactly what you ran and what you observed. A test you did not run is
  not evidence. Do not invent output, paths, or commit hashes.
- If you used a subagent or a tool, verify its claims against the repository
  before reporting success.
- Do not credit the AI tool in commits or pull requests. No `Co-Authored-By:`
  trailer naming an assistant, and no "Generated with Claude Code", Codex,
  Cursor, Copilot, Base44, or similar footer or badge in a commit message or a
  pull-request description. The person who opens the pull request is its
  author and answers for it.

## Pull-request checklist

- [ ] The change is on a branch and the diff contains only the intended files.
- [ ] Tests were added or updated, and the failing-first step was observed.
- [ ] The checks above pass; the commands and results are in the description.
- [ ] No secrets, data, build outputs, or local artifacts are in the diff.
- [ ] No AI co-author trailer or "Generated with …" line in the commits or the
      description.
- [ ] `docs/CHANGELOG.md` and the `wiki/` source are updated when needed.
- [ ] Security-sensitive changes have a maintainer review.
- [ ] CI is green; required checks were not bypassed.
