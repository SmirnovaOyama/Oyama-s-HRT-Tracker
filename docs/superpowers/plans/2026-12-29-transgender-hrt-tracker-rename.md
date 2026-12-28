# Transgender HRT Tracker Rename Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rename the project from Oyama's HRT Tracker to Transgender HRT Tracker across user-visible branding, technical identifiers, build/deployment scripts, documentation and wiki sources, while keeping legacy user data and historical attribution compatible.

**Architecture:** Change identifiers in cohesive slices (backup compatibility, app branding/copy, exports, metadata/desktop/release, Docker, docs/wiki). New exports/identifiers use the new name; existing user data formats and deployment resource identities are preserved, with explicit legacy readers and migration instructions.

**Tech Stack:** React + Vite + TypeScript, Tauri, Cloudflare Worker/D1/R2, Docker Compose shell scripts, Vitest, Playwright, Prettier.

**Spec:** `docs/superpowers/specs/2026-12-29-transgender-hrt-tracker-rename-design.md`

## Global Constraints

- Display name is **Transgender HRT Tracker**; canonical repository is `https://github.com/fantuanmtf/Transgender-HRT-Tracker`.
- Do not bump the version; keep `1.6.0` in `package.json`, lockfiles and Tauri config.
- Follow `docs/AI-GUIDE.md`: Prettier formatting, short imperative scoped commits, no AI co-author/generated-with attribution, no secrets.
- Do not push, publish the wiki, deploy, create releases, or modify remote GitHub/Cloudflare settings.
- Preserve MIT copyright, `LaoZhong-Mihari` credit, `Oyama Journal` design-inspiration comments, historical PR links, historical changelog entries, `docs/community-vote.md`, `src/shared/communityVote.ts`, historical vote i18n strings, `docs/smoke-test*`, existing `docs/superpowers` history and `wrangler.toml` resource names/IDs (`hrt-tracker`, D1 names/IDs, R2 `mahiro-contents`, bindings).
- Preserve localStorage/IndexedDB keys, including `PicturePage` `KEPT = 'oyama-picture-options'`, and keep `src/shared/siteClosed.ts` legacy host regex unchanged.
- Preserve `Dockerfile` `D1_DATABASE_NAME=hrt-tracker-prod`, Docker bind mount `./data:/data`, and Cargo package name `hrt-tracker`.
- New backup format is `transgender-hrt-complete-backup`; legacy `oyama-hrt-complete-backup` remains importable with its original account-tag derivation.
- Old GPG fingerprint `D8673DAE5E8222E597564DC20BAE60175E7820DB` is revoked; new fingerprint is `74E9A1F9139AE1037205C2C97F48C5124D0D5298E1869D676960F8D2ACE56096`. Do not invent a new public-key URL, filename, keyserver identity, or signing claim.
- Do not claim `trans-core.de` is live or `hrt.mahiro.uk` is restored; do not use `hrt.mahiro.uk` as an active default/CTA/OG URL.
- Existing independent Tools repository remains at `https://github.com/xunxunProjects/Oyama-s-HRT-Tracker-Tools`; display it as **HRT Tracker Tools** and note it has not been renamed.

## Review Focus

- A legacy backup whose `sourceAccount` was derived with `oyama-hrt-complete-backup/account/<owner>` must still classify as the same account when imported into that account and as another account otherwise; covered in Task 1 (`tests/backupBundle.test.ts`).
- A bundle with an unknown/malformed format must still be rejected, while legacy-format import works through the browser UI; covered in Task 1 (`tests/backupBundle.test.ts` and `e2e/complete-backup.spec.ts`).
- Hosts with an old `oyama-hrt` Compose project / `hrt-tracker` container must be refused safely with instructions that keep `./data`; covered in Task 5 (`tests/deploymentScripts.test.ts`).
- Missing/empty `VITE_API_ORIGIN` in the release workflow and expired `hrt.mahiro.uk` defaults in metadata/server/CSP must not slip through; covered in Task 4 (`tests/appMetadata.test.ts`, `tests/hrtPairing.test.ts`).
- Legacy site-closed host detection must keep blocking old hosted domains after the brand rename; covered by existing `tests/siteClosed.test.ts` (run unchanged in Task 11; do not modify its legacy host fixtures).

---

### Task 1: Complete backup format compatibility

**Files:**

- Modify: `src/utils/backupBundle.ts`
- Modify: `src/app/useBackupActions.ts`
- Modify: `tests/backupBundle.test.ts`
- Modify: `e2e/helpers.ts`
- Modify: `e2e/complete-backup.spec.ts`

**Interfaces:**

- Consumes: existing `CompleteBackupBundle`, `CompleteBackupContext`, `inspectCompleteBackupBundle`, `mergeCompleteBackupBundleToStorage`, `replaceCompleteBackupBundleToStorage`.
- Produces:
  - `export const COMPLETE_BACKUP_FORMAT = 'transgender-hrt-complete-backup'`
  - `export const LEGACY_COMPLETE_BACKUP_FORMAT = 'oyama-hrt-complete-backup'`
  - `export type CompleteBackupFormat = typeof COMPLETE_BACKUP_FORMAT | typeof LEGACY_COMPLETE_BACKUP_FORMAT`
  - `export const isCompleteBackupFormat = (value: unknown): value is CompleteBackupFormat => value === COMPLETE_BACKUP_FORMAT || value === LEGACY_COMPLETE_BACKUP_FORMAT`
  - `export const completeBackupAccountTag = (owner: string, format: CompleteBackupFormat = COMPLETE_BACKUP_FORMAT): string | undefined => ...` (hash input `${format}/account/${owner}`, unchanged `local` -> `undefined`)
  - `ParsedBundle.format?: CompleteBackupFormat`; `CompleteBackupBundle.format` remains the new-format literal.

- [ ] **Step 1: Update tests first to pin new and legacy behavior**

In `tests/backupBundle.test.ts`, import `LEGACY_COMPLETE_BACKUP_FORMAT`. Update the pinned test at the `names the account it was exported from only by a hash` case to:

```ts
const owner = 'synthetic-account-id';
const bundle = buildCompleteBackupBundleFromStorage(/* keep existing args */);
expect(completeBackupAccountTag(owner)).toBe('f7167c369c599b4b26776d5c085d240ab7b4a2bae8e9128f5667db39370bd208');
expect(completeBackupAccountTag(owner, LEGACY_COMPLETE_BACKUP_FORMAT)).toBe(
  '37c7f3c86ce6d5023385369227ad8d9e755e736833063123b000b0e336e2cb85',
);
expect(bundle.format).toBe(COMPLETE_BACKUP_FORMAT);
expect(bundle.sourceAccount).toBe(completeBackupAccountTag(owner));
expect(completeBackupAccountTag('synthetic-account-2')).not.toBe(bundle.sourceAccount);
expect(completeBackupAccountTag('local')).toBeUndefined();
expect(bundle.formatVersion).toBe(1);
```

Add tests: (a) legacy bundle with `format: LEGACY_COMPLETE_BACKUP_FORMAT` and legacy `sourceAccount` classifies `same` for `synthetic-account-1`, `other` for `synthetic-account-2`, and merges an event into a storage context; (b) `{ ...build(seed()), format: 'some-other-format' }` is rejected with `Unknown backup format`; (c) legacy-format bundle still rejects unknown `formatVersion`.

Update `e2e/helpers.ts` `makeBundle` default format to `'transgender-hrt-complete-backup'`. In `e2e/complete-backup.spec.ts`, change the expected export format and the malformed-envelope fixture format to the new format, and add a test under `complete backup import (L3 browser)` that imports a legacy bundle:

```ts
const incoming = makeBundle({
  format: 'oyama-hrt-complete-backup',
  modes: { transfem: { events: [event('legacy-dose', 4, stamp())] }, transmasc: {} },
});
await gotoApp(page);
await pasteAndImport(page, JSON.stringify(incoming));
await confirmDialog(page, 'Merge');
await expect(page.locator('[data-prompt="alert"]')).toContainText('Backup merged.');
await dismissAlert(page);
await page.reload();
await expect(page.getByRole('button', { name: 'Settings', exact: true })).toBeVisible();
expect(await readStorage(page, 'hrt-events')).toMatchObject([{ id: 'legacy-dose' }]);
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/backupBundle.test.ts`
Expected: FAIL for new format/legacy import assertions.

- [ ] **Step 3: Implement compatibility in `src/utils/backupBundle.ts` and `src/app/useBackupActions.ts`**

Add constants/type/helper at the format declaration. Change `completeBackupAccountTag` to accept optional `format` defaulting to `COMPLETE_BACKUP_FORMAT`. Add `format?: CompleteBackupFormat` to `ParsedBundle`; in `parseBundle`, compute `const format = isCompleteBackupFormat(raw.format) ? raw.format : undefined`, push `'Unknown backup format'` when undefined, and include `format` in returned objects after the root-object guard. In `buildMergePreview`, use `completeBackupAccountTag(context.owner, parsed.format ?? COMPLETE_BACKUP_FORMAT)`. Keep export creation writing `COMPLETE_BACKUP_FORMAT`.

In `src/app/useBackupActions.ts`, replace strict `COMPLETE_BACKUP_FORMAT` checks with `isCompleteBackupFormat(parsed.format)` (negated where rejecting) and remove the now-unused constant import.

- [ ] **Step 4: Run unit tests to verify they pass**

Run: `npx vitest run tests/backupBundle.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/utils/backupBundle.ts src/app/useBackupActions.ts tests/backupBundle.test.ts e2e/helpers.ts e2e/complete-backup.spec.ts
git commit -m "feat: migrate complete backup format with legacy import"
```

### Task 2: UI branding, i18n placeholders, links and server registration name

**Files:**

- Modify: `src/components/Wordmark.tsx`, `src/components/Sidebar.tsx`, `src/components/DoseForm.tsx`
- Modify: `src/pages/Onboarding.tsx`, `src/pages/Home.tsx`, `src/pages/YearReview.tsx`, `src/pages/Credits.tsx`, `src/pages/SiteClosed.tsx`, `src/pages/Settings.tsx`, `src/pages/CommunityVote.tsx`
- Modify: `src/data/pkReferences.ts`
- Modify: `src/i18n/locales/{en,zh,zh-TW,yue,ja,ko,ru,tr,uk}.ts`
- Modify: `src/server/trocador.ts`
- Modify: `tests/translations.test.ts`, `tests/trocador.test.ts`
- Do not modify: `src/pages/PicturePage.tsx` `KEPT='oyama-picture-options'`, historical vote strings in locales/`src/shared/communityVote.ts`, `Oyama Journal` comments.

**Interfaces:**

- Consumes: existing translation keys `plan.calendar_note`, `disclaimer`, `drawer.model_confirm`.
- Produces: all locales use `{host}` in `drawer.model_confirm`; `DoseForm` replaces `{host}`; new display name and canonical links.

- [ ] **Step 1: Add failing assertions**

In `tests/translations.test.ts`, add:

```ts
describe('canonical project name copy', () => {
  const locales = ['en', 'zh', 'zh-TW', 'yue', 'ja', 'ko', 'tr', 'ru', 'uk'] as const;
  for (const lang of locales) {
    it(`${lang} uses the new brand and a generic host placeholder`, () => {
      const pack = TRANSLATIONS[lang] as Record<string, string>;
      expect(pack['drawer.model_confirm']).toContain('{host}');
      expect(pack['drawer.model_confirm']).not.toContain('mahiro.uk');
      expect(pack['plan.calendar_note']).toContain('Transgender HRT Tracker');
      expect(pack['disclaimer']).toContain('Transgender HRT Tracker');
    });
  }
});
```

In `tests/trocador.test.ts` `buildAnonPayUrl` first test add:
`expect(url.searchParams.get('name')).toBe('Transgender HRT Tracker');`

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/translations.test.ts tests/trocador.test.ts`
Expected: FAIL on old brand/host/name.

- [ ] **Step 3: Implement UI/copy/link changes**

- `Wordmark.tsx` and `Sidebar.tsx` two-tone wordmark: first span `Transgender`, second span `HRT Tracker` (preserve `{' '}` spacing/two-tone styling); Sidebar `aria-label` -> `Transgender HRT Tracker`.
- `Onboarding.tsx`: kicker -> `'Transgender HRT Tracker'`.
- `Home.tsx`: picture `name` -> `['Transgender', 'HRT Tracker']`; keep `oyama-tracker-` file prefix change in Task 3.
- `Credits.tsx`: `REPO` -> `https://github.com/fantuanmtf/Transgender-HRT-Tracker`; sentence -> `Transgender HRT Tracker is maintained by everyone on this planet...` (keep community message/credits).
- `SiteClosed.tsx`: `REPO` -> new repo URL.
- `Settings.tsx`: GitHub link -> new repo URL.
- `CommunityVote.tsx`: DONATE link -> `https://github.com/fantuanmtf/Transgender-HRT-Tracker/blob/main/docs/DONATE.md`; leave historical vote option strings/UI logic untouched.
- `src/data/pkReferences.ts`: Algorithm Explanation URL -> `https://github.com/fantuanmtf/Transgender-HRT-Tracker/blob/main/docs/Algorithm%20Explanation.md`.
- `DoseForm.tsx`: `.replace('mahiro.uk', host)` -> `.replace('{host}', host)`.
- All 9 locale files: in `plan.calendar_note` and `disclaimer`, use the literal brand `Transgender HRT Tracker` in place of old project name, keeping surrounding translation natural; in `drawer.model_confirm`, replace `mahiro.uk` with `{host}` preserving locale punctuation. Leave `vote.split.option` untouched.
- `src/server/trocador.ts`: `params.set('name', 'Transgender HRT Tracker')`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/translations.test.ts tests/trocador.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/Wordmark.tsx src/components/Sidebar.tsx src/components/DoseForm.tsx src/pages/Onboarding.tsx src/pages/Home.tsx src/pages/YearReview.tsx src/pages/Credits.tsx src/pages/SiteClosed.tsx src/pages/Settings.tsx src/pages/CommunityVote.tsx src/data/pkReferences.ts src/i18n/locales src/server/trocador.ts tests/translations.test.ts tests/trocador.test.ts
git commit -m "feat: rename app branding and update current links"
```

### Task 3: Export names, PDF, calendar IDs and CSS token filename

**Files:**

- Rename: `src/styles/oyama-tokens.css` -> `src/styles/transgender-hrt-tokens.css`
- Modify: `src/index.css`, `src/styles/motion.css`, `src/services/pdfReport.ts`, `src/utils/planCalendar.ts`
- Modify: `src/pages/Home.tsx`, `src/pages/YearReview.tsx`, `src/pages/Plan.tsx`
- Modify: `tests/pdfReport.test.ts`, `tests/planRhythm.test.ts`, `e2e/year-review.spec.ts`
- Later docs/design references updated in Tasks 4/6/8.

**Interfaces:**

- Consumes: existing `buildPDFDocument`, `planToCalendar`, and picture download helpers.
- Produces: token file `src/styles/transgender-hrt-tokens.css`; PDF footer/creator new name; ICS `PRODID:-//Transgender HRT Tracker//Plan//EN`, UID suffix `@transgender-hrt-tracker`; filenames `transgender-hrt-tracker-YYYY-MM-DD.png`, `transgender-hrt-tracker-${year}.png`, `transgender-hrt-plan.ics`.

- [ ] **Step 1: Add/update failing tests**

- `tests/pdfReport.test.ts`: update token CSS path to `../src/styles/transgender-hrt-tokens.css`; add a test using `pagesOf([dose(at(2026, 3, 2))])` whose page text (joined with spaces) contains `Transgender` and `HRT Tracker`.
- `tests/planRhythm.test.ts`: update UID expectations to `@transgender-hrt-tracker`; add an assertion generated calendar includes `PRODID:-//Transgender HRT Tracker//Plan//EN` and does not contain `@oyama-tracker`.
- `e2e/year-review.spec.ts`: expected suggested filename -> `transgender-hrt-tracker-2026.png`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/pdfReport.test.ts tests/planRhythm.test.ts`
Expected: FAIL on missing new CSS file/new values.

- [ ] **Step 3: Implement**

- `git mv src/styles/oyama-tokens.css src/styles/transgender-hrt-tokens.css`; update header comment and all imports/references in `src/index.css`, `src/styles/motion.css` (header brand `Oyama motion system` -> `Transgender HRT Tracker motion system`, token path; keep Oyama Journal comments), `src/services/pdfReport.ts` comment/test path.
- `pdfReport.ts`: footer two-tone writes `Transgender` then `HRT Tracker` using `doc.getTextWidth('Transgender ')`; `setProperties({ creator: 'Transgender HRT Tracker' })` (leave title localized).
- `planCalendar.ts`: new PRODID and UID suffix. No ICS parser exists in repository; do not invent one. Migration docs in Task 7 explain users delete/re-export old events.
- `Home.tsx`: file prefix `oyama-tracker-` -> `transgender-hrt-tracker-`; `YearReview.tsx`: `useDrawnPicture(draw, \`transgender-hrt-tracker-${year}\`)`and picture name new;`Plan.tsx`: `link.download = 'transgender-hrt-plan.ics'`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/pdfReport.test.ts tests/planRhythm.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/styles/oyama-tokens.css src/styles/transgender-hrt-tokens.css src/index.css src/styles/motion.css src/services/pdfReport.ts src/utils/planCalendar.ts src/pages/Home.tsx src/pages/YearReview.tsx src/pages/Plan.tsx tests/pdfReport.test.ts tests/planRhythm.test.ts e2e/year-review.spec.ts
git commit -m "feat: rename exported identifiers and design tokens"
```

### Task 4: Package/desktop metadata, pairing origin fallback and release workflow

**Files:**

- Modify: `package.json`, `package-lock.json`
- Modify: `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`
- Modify: `index.html`, `vite.config.ts`
- Modify: `.github/workflows/release.yml`
- Modify: `src/server/hrtPairing.ts`, `tests/hrtPairing.test.ts`
- Create: `tests/appMetadata.test.ts`

**Interfaces:**

- Consumes: `src/server/hrtPairing.ts` request handlers `pairStart` and helper `verificationUrl`.
- Produces: `verificationUrl(env: Env, requestId: string, requestOrigin: string): string` with fallback `env.PUBLIC_APP_ORIGIN || requestOrigin`; new metadata values; release workflow requires `VITE_API_ORIGIN`.

- [ ] **Step 1: Add failing tests**

Create `tests/appMetadata.test.ts` reading project files and asserting:

- `package.json` and `package-lock.json` (root and `packages[''].name`) name `transgender-hrt-tracker`, version still `1.6.0`;
- `src-tauri/tauri.conf.json` `productName` and window `title` are `Transgender HRT Tracker`, `identifier` is `com.fantuanmtf.transgenderhrttracker`, serialized JSON does not contain `hrt.mahiro.uk`;
- `src-tauri/Cargo.toml` keeps `name = "hrt-tracker"`, has new description containing `Transgender HRT Tracker`, authors do not mention `SmirnovaOyama`;
- `index.html` has `<title>Transgender HRT Tracker</title>`, no `https://hrt.mahiro.uk`, contains `/og.png?v=2`;
- `vite.config.ts` manifest contains `name: 'Transgender HRT Tracker'` and `short_name: 'Transgender HRT Tracker'`;
- `.github/workflows/release.yml` contains `/Applications/Transgender HRT Tracker.app`, `Transgender HRT Tracker`, `VITE_API_ORIGIN: ${{ vars.VITE_API_ORIGIN }}`, the guard `if [ -z "${VITE_API_ORIGIN:-}" ]`, and no `hrt.mahiro.uk`.

In `tests/hrtPairing.test.ts` add:

```ts
it('falls back to the request origin when PUBLIC_APP_ORIGIN is unset', async () => {
  (env as { PUBLIC_APP_ORIGIN?: string }).PUBLIC_APP_ORIGIN = '';
  const started = await startPairing();
  expect(started.response.status).toBe(200);
  expect(started.body?.verification_url).toMatch(/^https:\/\/example\.com\/settings\?hrtPair=/);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/appMetadata.test.ts tests/hrtPairing.test.ts`
Expected: FAIL on old values/fallback.

- [ ] **Step 3: Implement**

- `package.json` `name` and lockfile root names -> `transgender-hrt-tracker`; keep version `1.6.0`.
- `src-tauri/tauri.conf.json`: productName/window title `Transgender HRT Tracker`, identifier `com.fantuanmtf.transgenderhrttracker`, remove `https://hrt.mahiro.uk` from `csp`/`devCsp` connect-src, keep self/localhost.
- `src-tauri/Cargo.toml`: description `Transgender HRT Tracker desktop app`, authors `["Transgender HRT Tracker contributors"]`, keep package name/version. Update `src-tauri/Cargo.lock` only if it names the package (it should stay `hrt-tracker`; do not invent changes).
- `index.html`: title/og:title/twitter:title `Transgender HRT Tracker`; og:image/twitter:image -> `/og.png?v=2`; keep description.
- `vite.config.ts` PWA manifest name/short_name new.
- `src/server/hrtPairing.ts`: pass `new URL(request.url).origin` at all `verificationUrl` call sites; signature includes `requestOrigin`; origin `(env.PUBLIC_APP_ORIGIN || requestOrigin).replace(/\/+$/, '')`.
- `.github/workflows/release.yml`: new mac app path/title; env `VITE_API_ORIGIN: ${{ vars.VITE_API_ORIGIN }}`; add a desktop-build step before building that fails with `::error::Set the VITE_API_ORIGIN repository variable to your deployed origin before releasing desktop builds.` when `VITE_API_ORIGIN` is empty. Update nearby comments.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/appMetadata.test.ts tests/hrtPairing.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json src-tauri/tauri.conf.json src-tauri/Cargo.toml index.html vite.config.ts .github/workflows/release.yml src/server/hrtPairing.ts tests/hrtPairing.test.ts tests/appMetadata.test.ts
git commit -m "feat: rename package metadata and remove expired origin defaults"
```

### Task 5: Docker naming and safe legacy upgrade detection

**Files:**

- Modify: `compose.yaml`, `scripts/docker-install.sh`, `scripts/Dependency-Detection.sh`
- Modify: `.github/workflows/docker-publish.yml` (inspect comments/current naming; image already derives from `github.repository`)
- Modify: `tests/deploymentScripts.test.ts`, `e2e/start-worker.sh`
- Do not modify: `Dockerfile` `D1_DATABASE_NAME`, `wrangler.toml`, volume `./data:/data`.

**Interfaces:**

- Consumes: existing Docker Compose project/container variables and test fake binaries.
- Produces: `PROJECT_NAME=transgender-hrt-tracker`, `CONTAINER_NAME=transgender-hrt-tracker`, service/container_name `transgender-hrt-tracker`, local image `transgender-hrt-tracker:local`; `Dependency-Detection.sh` recognizes new stack and warns about legacy `oyama-hrt`/`hrt-tracker`; `docker-install.sh` refuses to start while legacy `oyama-hrt`/`hrt-tracker` exists and explains stopping old stack while keeping `./data`.

- [ ] **Step 1: Update/extend tests first**

In `tests/deploymentScripts.test.ts`:

- Extend `fakeCommands` options with `legacyContainerExists?: boolean` and `legacyContainerProject?: string` (default `'oyama-hrt'`); default `containerProject` -> `'transgender-hrt-tracker'`.
- Make fake `docker inspect` inspect the last argument (container name): return success/project for `transgender-hrt-tracker` when `containerExists`, and for `hrt-tracker` when `legacyContainerExists`; otherwise fail. Preserve `-f` label output.
- Update existing test `accepts the port when the existing hrt-tracker container owns it` to new container/project and expected output `existing transgender-hrt-tracker container`.
- Add Dependency-Detection test: `fakeCommands({ legacyContainerExists: true })`, run `scripts/Dependency-Detection.sh --docker`, expect status `0`, output contains `oyama-hrt` and `docker compose -p oyama-hrt down`.
- Add docker-install test: `fakeCommands({ legacyContainerExists: true })`, run `docker-install.sh --yes --mode loopback`, expect status `1`, stderr contains `oyama-hrt`, `docker compose -p oyama-hrt down`, `./data`; assert no new `.env` was created (or existing `.env` untouched).
- `e2e/start-worker.sh`: temp dir prefix -> `transgender-hrt-e2e.XXXXXX`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/deploymentScripts.test.ts`
Expected: FAIL on legacy container tests/new names.

- [ ] **Step 3: Implement scripts and compose changes**

- `compose.yaml`: service/container_name/container image/local image new names; update GHCR comment to `ghcr.io/fantuanmtf/transgender-hrt-tracker:latest`; keep `./data:/data`.
- `.github/workflows/docker-publish.yml`: keep `IMAGE_NAME` based on `${{ github.repository }}` (resolves to new repo automatically); update any stale brand comments/current naming.
- `scripts/docker-install.sh`: update header/help brand text and `PROJECT_NAME`/`CONTAINER_NAME`; add `check_legacy_stack` that, when docker is available and `docker inspect hrt-tracker` succeeds with Compose label project `oyama-hrt`, dies with clear message: `An older Oyama's HRT Tracker Docker stack (project oyama-hrt, container hrt-tracker) is still present. Stop it with 'docker compose -p oyama-hrt down', then rerun; ./data is kept and will be reused.`; call it in main before `ensure_env` (after option/port validation). Do not remove/stop containers automatically.
- `scripts/Dependency-Detection.sh`: update `PROJECT_NAME`/`CONTAINER_NAME`, port check message and container check to new name/project; add legacy check warning (`record 'container hrt-tracker' warn "legacy container from the oyama-hrt Compose project; stop the old stack with 'docker compose -p oyama-hrt down' and reuse ./data"`); if an unrelated container named `hrt-tracker` exists, record info/warn without failing. Keep `/var/lib/hrt-tracker` path unchanged.
- `Dockerfile` check: no old brand edit except confirm internal D1 name stays; `wrangler.toml` untouched.

- [ ] **Step 4: Run tests and syntax checks**

Run: `npx vitest run tests/deploymentScripts.test.ts`
Run: `bash -n scripts/docker-install.sh scripts/Dependency-Detection.sh scripts/publish-wiki.sh`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add compose.yaml scripts/docker-install.sh scripts/Dependency-Detection.sh tests/deploymentScripts.test.ts e2e/start-worker.sh
git commit -m "feat: rename Docker stack and detect legacy upgrade"
```

### Task 6: Design sources and asset regeneration attempt

**Files:**

- Modify: `design/og/og.html`, `design/og/README.md`
- Modify: `design/readme/hero.html`
- Modify: `design/system/README.md`, `.cursor/rules/design-system.mdc`
- Possibly regenerate (only if tooling works): `public/og.png`, README/design rendered images.

**Interfaces:**

- Consumes: existing design source/render scripts.
- Produces: source mockups show `Transgender HRT Tracker`; OG source no longer presents `hrt.mahiro.uk` as live host; design system docs point to `src/styles/transgender-hrt-tokens.css`.

- [ ] **Step 1: Update source copy**

- `design/og/og.html`: title/heading `Transgender HRT Tracker`; replace dead `hrt.mahiro.uk` site text with neutral/project label (e.g. `Open source · Self-hosted`), no invented live domain.
- `design/og/README.md`: remove claim that sharing `hrt.mahiro.uk` links is the only usage; describe rendering/serving from the deployed origin and update commands if paths changed.
- `design/readme/hero.html`: `<h1>Transgender HRT Tracker</h1>`; keep visual style.
- `design/system/README.md`: title `# Transgender HRT Tracker design system, v3 (1.5.2)`, token path new.
- `.cursor/rules/design-system.mdc`: heading/description `Transgender HRT Tracker 设计系统`, token path new. Keep Oyama Journal attribution.
- Inspect text assets under `public/` (HTML/SVG/manifest etc.; not binaries) for old brand references and update current text only.

- [ ] **Step 2: Attempt asset regeneration safely**

Check documented render commands. Try OG render with `npx -p playwright node design/og/render.cjs` only if Playwright/chromium is available; try README screenshots only if the dev server/Playwright flow works locally. If unavailable or would require network/install, leave binaries untouched and report `public/og.png` / README images still reflect old text so user knows; do not brute-force replace binaries.

- [ ] **Step 3: Verify and commit**

Run: `npx prettier --check design .cursor/rules/design-system.mdc`
Expected: PASS (or run Prettier on changed files).
Commit tracked source files plus any successfully regenerated assets:

```bash
git add design/og/og.html design/og/README.md design/readme/hero.html design/system/README.md .cursor/rules/design-system.mdc
git commit -m "docs: rename design sources"
```

### Task 7: Bilingual migration documentation and wiki migration page

**Files:**

- Create: `docs/MIGRATION.md`, `docs/MIGRATION.zh-CN.md`, `wiki/Migration.md`

**Interfaces:**

- Consumes: naming/compatibility decisions in spec.
- Produces: migration docs linked from README(s), AI-GUIDE, wiki navigation; standalone wiki migration page.

- [ ] **Step 1: Write `docs/MIGRATION.md` (English) and `docs/MIGRATION.zh-CN.md` (Chinese)**

Both cover accurately:

1. Hosted site `hrt.mahiro.uk` is closed; only data download remains; no new official domain is announced (`trans-core.de` is not claimed live).
2. Repo now `fantuanmtf/Transgender-HRT-Tracker`; old `xunxunProjects/Oyama-s-HRT-Tracker` / `SmirnovaOyama/Oyama-s-HRT-Tracker` redirects; community-maintained; new repo has no release at the time of writing (links go to canonical releases page, don't claim published artifacts).
3. Mapping table: display name; npm `oyama-s-hrt-tracker` -> `transgender-hrt-tracker` (Cargo crate stays `hrt-tracker`); Tauri identifier `com.smirnovayama.hrttracker` -> `com.fantuanmtf.transgenderhrttracker`; CSS tokens file `oyama-tokens.css` -> `transgender-hrt-tokens.css`; ICS PRODID/UID suffix `@oyama-tracker` -> `@transgender-hrt-tracker`; filenames `oyama-tracker-*` -> `transgender-hrt-tracker-*`, `oyama-plan.ics` -> `transgender-hrt-plan.ics`; backup format `oyama-hrt-complete-backup` -> `transgender-hrt-complete-backup` (import accepts legacy); Docker project/container/service `oyama-hrt`/`hrt-tracker` -> `transgender-hrt-tracker`; images local/`ghcr.io/fantuanmtf/transgender-hrt-tracker`.
4. Browser users: localStorage/IndexedDB keys unchanged, data stays in place; exporting writes new format; old backups import with legacy account tag compatibility; next export upgrades.
5. Desktop users: identifier changes WebView data directory; export a complete backup from old app **before** updating, install new app, import backup. Do not assume old data appears automatically.
6. Docker users: stop old stack `docker compose -p oyama-hrt down` (or remove old `hrt-tracker` container after stopping), start new compose project reusing `./data`; never delete data; scripts detect old stack and refuse with instructions; D1/R2/Worker deployment names and IDs unchanged for existing Cloudflare deployments.
7. Calendar users: new exports use new PRODID/UID; app has no ICS import parser, so delete/re-import or replace old reminders/subscription as needed; old UID suffix no longer generated.
8. Security: old GPG key fingerprint `D8673DAE5E8222E597564DC20BAE60175E7820DB` revoked; new fingerprint `74E9A1F9...` full `74E9A1F9139AE1037205C2C97F48C5124D0D5298E1869D676960F8D2ACE56096`; key file in v1.6.0 release was `oyama-release-key.asc` though old docs named `xunxunProjects-public.asc`; no verified new public key download/keyserver/signed artifact yet; verify future release key with `gpg --show-keys --with-fingerprint <keyfile>` and compare fingerprint before `gpg --verify`.
9. Tools repo remains `xunxunProjects/Oyama-s-HRT-Tracker-Tools` (display HRT Tracker Tools), not renamed.
10. Self-hosting/Cloudflare note: @SweetSophia handles domain/Cloudflare externally; Workers Paid (USD $5/month) is sufficient for login/database-query needs as recommendation; do not claim it is already configured.
11. Funding policy: historical 2026-11 vote kept 40/30/30 records unchanged; current split is @fantuanmtf 35%, @SweetSophia 40% (domain/Cloudflare), project development/maintenance 25%; addresses unchanged.

- [ ] **Step 2: Write `wiki/Migration.md`**

Provide English + Chinese summary sections, mapping table, key migration steps for browser/desktop/Docker/calendar/security, and links to both `docs/MIGRATION.md` and `docs/MIGRATION.zh-CN.md` (use full GitHub blob URLs or repository-relative links consistent with wiki style).

- [ ] **Step 3: Verify and commit**

Run: `npx prettier --check docs/MIGRATION.md docs/MIGRATION.zh-CN.md wiki/Migration.md`
Expected: PASS after formatting.
Commit:

```bash
git add docs/MIGRATION.md docs/MIGRATION.zh-CN.md wiki/Migration.md
git commit -m "docs: add rename migration guides"
```

### Task 8: README, donation and current docs updates

**Files:**

- Modify: `README.md`, `docs/README.zh-CN.md`
- Modify: `docs/DONATE.md`, `docs/DONATE.zh-CN.md`
- Modify: `docs/AI-GUIDE.md`, `docs/CHANGELOG.md`, `docs/Algorithm Explanation.md`
- Modify: `docs/tool-interface/TOOL_API.md`, `docs/backup-schema-audit/BACKUP_TEST_VECTORS.md`, `docs/hrt-protocol/PQ_MIGRATION.md` (only current Tools label if appropriate)
- Do not modify: historical changelog entries, `docs/community-vote.md`, `docs/smoke-test*`, historical `docs/superpowers/*`, `LICENSE`.

**Interfaces:**

- Consumes: migration docs from Task 7; donation split decision.
- Produces: current docs/README use new brand/repo links, new 35/40/25 split, migration links, no dead issue links, no stale hosted-site claims.

- [ ] **Step 1: Update READMEs**

For both languages:

- Hero alt/name -> `Transgender HRT Tracker`.
- Fork/releases/clone/contributors links -> new canonical repo; clone commands `git clone https://github.com/fantuanmtf/Transgender-HRT-Tracker.git` and `cd Transgender-HRT-Tracker`.
- Replace issue CTA (new repo issues disabled) with repository/PR/security-advisory guidance; do not link old issue lists.
- Tools display **HRT Tracker Tools**, keep real URL `https://github.com/xunxunProjects/Oyama-s-HRT-Tracker-Tools` and note it is an independent repo not renamed.
- Add migration guide links (`docs/MIGRATION.md` / `docs/MIGRATION.zh-CN.md` as appropriate) and accurate note that hosted site is closed and new repo currently has no release; keep release links pointing to new canonical releases page.
- Donation split text -> 35% @fantuanmtf / 40% @SweetSophia (domain & Cloudflare) / 25% project development & maintenance; keep Monero/BTC addresses exactly unchanged; explain old 30/30/40 vote is historical where relevant.
- Disclaimer old project name -> new; if any hosted-instance language is stale (public instance closed), clarify rather than presenting dead instance as active.

- [ ] **Step 2: Update DONATE docs**

Both `docs/DONATE.md` and `docs/DONATE.zh-CN.md`: new project name; update why donations/usage to current reality (no active public hosted instance; domain/Cloudflare/self-host infrastructure, development/testing); new split 35% @fantuanmtf, 40% @SweetSophia (domain & Cloudflare), 25% project development/maintenance; Workers Paid $5/month sufficient recommendation where deployment costs discussed; addresses unchanged; explain old 30/30/40 is historical record.

- [ ] **Step 3: Update current docs**

- `docs/AI-GUIDE.md`: update scope/intro name, `oyama-tokens.css` -> `transgender-hrt-tokens.css`, package/Tauri/backup format references, add migration doc link near docs index.
- `docs/CHANGELOG.md`: update current releases link to new repo; keep historical version entries/names untouched.
- `docs/Algorithm Explanation.md`: title -> `# Transgender HRT Tracker: Pharmacokinetic Models`; keep @SmirnovaOyama attribution.
- `docs/tool-interface/TOOL_API.md`: backup format new; document legacy format accepted on import; update any current name/repo link.
- `docs/backup-schema-audit/BACKUP_TEST_VECTORS.md`: new format prefix for source account tag; document legacy prefix hash still accepted and legacy tag derivation; update hash vectors consistent with Task 1.
- `docs/hrt-protocol/PQ_MIGRATION.md`: keep real Tools repo URL; label display HRT Tracker Tools/not renamed if touched.
- Leave historical docs/plans/smoke tests/community vote unchanged.

- [ ] **Step 4: Audit and commit**

Run: `rg -n "Oyama's HRT Tracker|oyama-s-hrt-tracker|oyama-tokens|com\\.smirnovayama|oyama-plan\\.ics|oyama-tracker|mahiro\\.uk|xunxunProjects/Oyama-s-HRT-Tracker" README.md docs/README.zh-CN.md docs/DONATE.md docs/DONATE.zh-CN.md docs/AI-GUIDE.md docs/CHANGELOG.md "docs/Algorithm Explanation.md" docs/tool-interface docs/backup-schema-audit docs/hrt-protocol` and verify only intentional historical/attribution/compat mentions remain.
Run: `npx prettier --check README.md docs/README.zh-CN.md docs/DONATE.md docs/DONATE.zh-CN.md docs/AI-GUIDE.md docs/CHANGELOG.md docs/MIGRATION.md docs/MIGRATION.zh-CN.md`
Expected: PASS.
Commit changed files with `git add <paths>` and `git commit -m "docs: update README and project documentation"`.

### Task 9: GitHub community docs and security/signing key rotation

**Files:**

- Modify: `.github/SECURITY.md`, `.github/CONTRIBUTING.md`, `.github/CODE_OF_CONDUCT.md`
- Modify: `.github/pull_request_template.md` and all `.github/ISSUE_TEMPLATE/*.yml` where they contain current old brand/repo links
- Do not modify: historical docs/plans/release notes.

**Interfaces:**

- Consumes: security fingerprint facts and new repo URL.
- Produces: current GitHub docs use new repo/security advisory links, issues-disabled guidance, accurate revoked/new signing fingerprints and verification instructions.

- [ ] **Step 1: Update `.github/SECURITY.md`**

- Reporting links -> `https://github.com/fantuanmtf/Transgender-HRT-Tracker/security/advisories/new` (or `/security/policy` per page context).
- Remove "hosted site" from supported versions (site closed); update issue-template/issue-reporting guidance because Issues are disabled (use repository/PR/security advisory; do not link old issues).
- Rewrite release signing section in English + Chinese:
  - Old fingerprint `D8673DAE5E8222E597564DC20BAE60175E7820DB` (uid `xunxunProjects`, from v1.6.0 asset `oyama-release-key.asc`) is **revoked**; old docs' `xunxunProjects-public.asc` filename mismatch should be noted honestly; do not trust old signatures/key file.
  - New expected fingerprint for future releases: `74E9A1F9139AE1037205C2C97F48C5124D0D5298E1869D676960F8D2ACE56096`.
  - No verified new public key download location/keyserver identity or signed release artifact is published in this repo at time of writing; don't invent key filenames/URLs/keyserver claims.
  - Tell users to verify a future key file with `gpg --show-keys --with-fingerprint <keyfile>` and compare the full fingerprint, then verify signature/checksum; report mismatch via security advisory.

- [ ] **Step 2: Update remaining GitHub docs/templates**

- `CONTRIBUTING.md`: clone/cd new repo; replace "open an issue" instructions with repository/PR/security advisory paths since Issues disabled; keep contribution rules/version/format guidance.
- `CODE_OF_CONDUCT.md`: private reporting links -> new repo security advisories.
- Issue/PR templates/config: update security/repo/current brand links to new canonical repo; leave template files in place (even though Issues currently disabled).
- Search `.github` for old brand/repo/host links and update current references only; don't touch historical docs.

- [ ] **Step 3: Verify and commit**

Run: `rg -n "Oyama's HRT Tracker|oyama-s-hrt-tracker|xunxunProjects/Oyama-s-HRT-Tracker|SmirnovaOyama/Oyama-s-HRT-Tracker|hrt\\.mahiro\\.uk" .github`
Expected: only intentional historical/security fingerprint context (none of old hosted site as current link).
Run: `npx prettier --check .github`
Expected: PASS.
Commit:

```bash
git add .github/SECURITY.md .github/CONTRIBUTING.md .github/CODE_OF_CONDUCT.md .github/ISSUE_TEMPLATE
git commit -m "docs: update GitHub community and security guidance"
```

### Task 10: Wiki pages and publish script remote preference

**Files:**

- Modify: `wiki/Home.md`, `wiki/_Sidebar.md`, `wiki/_Footer.md`
- Modify: `wiki/Security.md`, `wiki/Security-Reporting.md`, `wiki/Security-Researchers.md`
- Modify: `wiki/Developers.md`, `wiki/Local-Tool.md`, `wiki/Usage.md`
- Modify: `wiki/Deployment.md`, `wiki/Deployment-Local.md`, `wiki/Deployment-Docker.md`, `wiki/Deployment-VPS.md`, `wiki/Deployment-Cloudflare.md` (inspect/update current names/links)
- Modify: `wiki/Recent-Updates.md` (current repo/command/entry only; preserve historical PR links/snapshot facts)
- Inspect remaining `wiki/*.md` for old current brand/repo/host references and donation split text.
- Modify: `scripts/publish-wiki.sh`
- Do not execute publish.

**Interfaces:**

- Consumes: new repo URL, migration docs, legacy Docker upgrade, Tools real URL, security fingerprints.
- Produces: current wiki entries use new brand/repo links; Migration page reachable; `publish-wiki.sh` prefers `origin` and keeps `WIKI_URL` override.

- [ ] **Step 1: Update wiki current pages**

- `Home.md`: brand new; current repo/download/clone links new; add Migration link; keep version policy v1.6.0 unchanged; Tools wiki/real URL retained with label **HRT Tracker Tools** / note independent repo not renamed; no new domain claims.
- `_Sidebar.md`: add Migration link; keep structure.
- `_Footer.md`: new brand/source link; remove/replace issues link with repository/PR/security path (Issues disabled); Tools URL real label HRT Tracker Tools; keep Monero/BTC addresses unchanged.
- Security pages: reporting/advisory/policy links new repo; update signing guidance same facts as Task 9 (old revoked fingerprint, new expected fingerprint, no invented key file/link); update fork/clone links new.
- `Developers.md`, `Local-Tool.md`, `Usage.md`: clone/cd/new repo links; Tools URLs real + label; update old brand prose.
- Deployment pages: clone URLs new; `docker compose -p oyama-hrt` -> new project with note that old stack should be stopped and `./data` reused; VPS systemd Description new display name (keep `/opt/hrt-tracker` path internal); add/reference migration/Cloudflare Workers Paid recommendation and note Cloudflare setup is handled separately by @SweetSophia; no stale hosted site defaults.
- Check wiki current funding/donation text: update current split to 35% @fantuanmtf / 40% @SweetSophia / 25% project development where current allocation is stated; leave historical 2026-11 vote/30-30-40 records untouched if cited as history. Keep Monero/BTC addresses unchanged.
- `Recent-Updates.md`: preserve historical PR links to `xunxunProjects`/historical snapshots and historical facts; update only current repository references/current command/entry (e.g., current `gh pr list --repo fantuanmtf/Transgender-HRT-Tracker`), do not rewrite historical PR links.
- Link `Migration` in Home/sidebar/footer and ensure names match `wiki/Migration.md`.

- [ ] **Step 2: Update `scripts/publish-wiki.sh`**

Change remote preference while `WIKI_URL` unset: prefer `origin` (new canonical repository) over `upstream`; fallback to `upstream` only if `origin` missing; error message `publish-wiki: no origin or upstream remote; set WIKI_URL`. Update comment/help text that canonical origin is preferred. Keep `--check`, `--dry-run`, uninitialized-wiki instructions intact; do not run network publish.

- [ ] **Step 3: Verify and commit**

Run: `bash -n scripts/publish-wiki.sh`
Run: `npx prettier --check wiki scripts/publish-wiki.sh` (Prettier formats markdown; shell not Prettier-supported if ignored; run `npx prettier --check wiki`)
Run: `rg -n "Oyama's HRT Tracker|oyama-s-hrt-tracker|xunxunProjects/Oyama-s-HRT-Tracker|SmirnovaOyama/Oyama-s-HRT-Tracker|hrt\\.mahiro\\.uk" wiki` and verify only intentional historical links/notes/attribution remain (historical `Recent-Updates.md` PR links allowed).
Expected: PASS.
Commit:

```bash
git add wiki scripts/publish-wiki.sh
git commit -m "docs: update wiki for Transgender HRT Tracker"
```

### Task 11: Final verification and audit

**Files:**

- Verify all modified files; update `docs/superpowers/specs/2026-12-29-transgender-hrt-tracker-rename-design.md` status to `已批准` if not already done (and commit design/plan docs by path if still untracked).
- Fix only failures found (formatting/tests/docs leftovers) and commit as `chore: finalize rename verification` if needed.

- [ ] **Step 1: Run automated verification**

Run:

```bash
npm run format:check
npx tsc --noEmit
npm test
npm run build
```

Expected: all PASS. If Playwright environment supports it, run targeted E2E:

```bash
npx playwright test -c e2e e2e/year-review.spec.ts e2e/complete-backup.spec.ts
```

If environment cannot launch browser/worker, record exact limitation; do not claim E2E passed.

- [ ] **Step 2: Audit remaining old brand/domain references**

Run:

```bash
rg -n "Oyama's HRT Tracker|oyama-s-hrt-tracker|oyama-tokens|tokens\\.css|com\\.smirnovayama|oyama-plan\\.ics|oyama-tracker-20|@oyama-tracker|oyama-hrt-complete-backup|hrt\\.mahiro\\.uk|xunxunProjects/Oyama-s-HRT-Tracker" --glob '!node_modules' --glob '!dist' .
```

Inspect every hit. Expected allowed categories only: legacy compatibility constants/readers/tests (`backupBundle.ts` legacy format, `tests/backupBundle.test.ts`, e2e legacy fixtures, `siteClosed.ts` + legacy host test, `docs/MIGRATION*`, `wiki/Migration.md`), historical docs/PR links/attribution (`docs/community-vote.md`, historical `docs/superpowers/*`, smoke tests, `wiki/Recent-Updates.md`, `LICENSE`), old-key/migration/security explanation, and `Oyama Journal` inspiration comments. No user-visible current brand, current repo CTA, package/build metadata, active defaults, or release workflow dead origin should remain. Also verify `wrangler.toml` resource names/IDs unchanged, `LICENSE` untouched, version remains `1.6.0`, no secrets or new AI attribution in commits.

- [ ] **Step 3: Fix and commit if needed**

Fix any leftover issues with Prettier/tests, rerun relevant verification, and commit only changed files with `git commit -m "chore: finalize rename verification"`. Ensure no push/wiki publish/remote mutation occurred.

- [ ] **Step 4: Report**

Summarize changed areas, test/verification results including any skipped E2E/asset regeneration limitation, files intentionally preserved for compatibility/history, and note that push/publishing wiki remains user-controlled.
