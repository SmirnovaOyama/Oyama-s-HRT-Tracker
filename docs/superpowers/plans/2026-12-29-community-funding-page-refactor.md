# Community Funding Page Refactor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove the ended funding vote and replace it with a permanent, no-login Support / donation page using the single canonical XMR address, Trocador invoice API, and current 40/40/20 funding disclosure.

**Architecture:** A new `src/shared/donation.ts` owns the canonical XMR address, split constants, and client-side invoice input validation; server donation routes use that constant directly and retain only the Trocador invoice/webhook path plus `donation_trades`. All vote modules, routes, admin/UI plumbing, translations, and docs are deleted, with migration `0022` dropping old vote and donation-address tables while preserving `donation_trades`.

**Tech Stack:** React + TypeScript + Vite, Cloudflare Worker/D1, Vitest, Prettier, i18n dictionary maps, SQLite migrations.

**Spec:** `docs/superpowers/specs/2026-12-29-community-funding-page-refactor-design.md`

## Global Constraints

- Canonical public XMR address: `868Nd59CYJhdBh1E2An4b99BffG99PBxL8tU9PDU3PxWeLAebFgSahD1kqw3t8PafDF48FTN9UF5Sfj3WpYdHkPxEMdShJJ`.
- No public BTC address and no old XMR addresses anywhere in active source, tests, docs, wiki, or translations.
- Current split: @fantuanmtf 40% (server costs), @SweetSophia 40%, project development & maintenance 20%.
- Support page never requires sign-in, never shows voting UI/results/old team name/old 30/30/40 numbers.
- Historical exemptions from cleanup: `docs/superpowers/*`, old migrations `0013`/`0016`/`0017`, CHANGELOG entries for ≤1.6.0, `wiki/Recent-Updates.md`, `wiki/AI-Contributors.md`, historical audits/smoke tests/todo, existing `src/data/updates.ts` entries.
- Migration `0022` must not drop `donation_trades`; do not edit old migrations; keep version `1.6.0`.
- Working branch: `feat/community-funding-page`, based on `main` after `942f07fe`; no production deploy/D1 mutation/wiki publish; PR creation only.
- Run Prettier on all touched files; commits must not contain AI co-author or "Generated with" lines.

## Review Focus

1. Empty/whitespace/overlong/unsupported Trocador ticker or network input: Support page must show inline validation without calling the invoice API — tested by `parseSupportInvoiceInput` tests in Task 3 and page/API error tests in Task 1.
2. Trocador timeout, network failure, malformed/non-`trocador.app` invoice URL: invoice creation must fail cleanly and never open an unsafe URL — tested in `tests/trocador.test.ts` in Task 1.
3. Fresh D1 database or stale old address storage: donation flow must use the constant address, create only `donation_trades` on demand, and not query `donation_addresses` — tested in `tests/donation.test.ts` and `tests/supportRefactor.test.ts` in Tasks 1–2.
4. Any surviving vote API/UI route or admin donation endpoint after deletion: `/api/vote`, `/api/vote/me`, `/api/admin/donation`, `CommunityVote*`, `settings-community`, and vote sign-in reasons must not be reachable or referenced by active app code — tested in `tests/supportRefactor.test.ts` in Tasks 2–3.
5. Active documentation or tests accidentally retaining an old public address, old 30/30/40 split, old vote API, or old team attribution: allowed old mentions only in the exempt historical files — tested by `tests/supportDocs.test.ts` in Task 4.

---

### Task 1: Canonical donation contract, server simplification, admin UI removal, migration

**Files:**

- Create: `src/shared/donation.ts`
- Create: `migrations/0022_drop_vote_and_donation_addresses.sql`
- Modify: `src/services/donation.ts`
- Modify: `src/server/donation.ts`
- Modify: `src/server/routes/public.ts`
- Modify: `src/server/routes/admin.ts`
- Delete: `src/pages/admin/DonationPanel.tsx`
- Modify: `src/pages/admin/index.tsx`
- Modify: `src/pages/admin/types.ts`
- Test: `tests/donation.test.ts`, `tests/trocador.test.ts`, `tests/donationAddress.test.ts`, `tests/supportDonation.test.ts`

**Interfaces:**

- Consumes: existing `validateMoneroAddress`, `upsertDonationTrade`, `createAnonPayInvoice`, `parseInvoiceRequest` contracts; existing `donation_trades` table shape.
- Produces:
  - `export const DONATION_MONERO_ADDRESS: string`
  - `export const DONATION_SPLIT = { fantuanmtf: 40, sweetSophia: 40, project: 20 } as const`
  - `export const TROCADOR_NETWORKS = ['Mainnet', 'ERC20', 'TRC20', 'BEP20'] as const`
  - `export function parseSupportInvoiceInput(ticker: string, network: string): { ticker: string; network: string } | null`
  - `export function validateMoneroAddress(address: string): boolean`
  - `export function upsertDonationTrade(env: DonationEnv, trade: TrocadorTrade, payload: string): Promise<void>`
  - `DonationInvoice { id: string; url: string }` and `donationService.createInvoice(ticker: string, network: string): Promise<DonationInvoice>`

- [ ] **Step 1: Create branch and write failing tests**

Run: `git switch -c feat/community-funding-page`

Add `tests/supportDonation.test.ts` with assertions for the new module, migration, and removed admin donation surface:

```ts
import { existsSync, readFileSync } from 'node:fs';
import { DONATION_MONERO_ADDRESS, DONATION_SPLIT, parseSupportInvoiceInput } from '../src/shared/donation';
import { validateMoneroAddress } from '../src/server/donation';

test('canonical XMR address and split are fixed', () => {
  expect(DONATION_MONERO_ADDRESS).toBe(
    '868Nd59CYJhdBh1E2An4b99BffG99PBxL8tU9PDU3PxWeLAebFgSahD1kqw3t8PafDF48FTN9UF5Sfj3WpYdHkPxEMdShJJ',
  );
  expect(validateMoneroAddress(DONATION_MONERO_ADDRESS)).toBe(true);
  expect(DONATION_SPLIT).toEqual({ fantuanmtf: 40, sweetSophia: 40, project: 20 });
  expect(Object.values(DONATION_SPLIT).reduce((a, b) => a + b, 0)).toBe(100);
});

test('Trocador input validation normalizes and rejects bad values', () => {
  expect(parseSupportInvoiceInput(' BTC ', 'Mainnet')).toEqual({ ticker: 'btc', network: 'Mainnet' });
  expect(parseSupportInvoiceInput('', 'Mainnet')).toBeNull();
  expect(parseSupportInvoiceInput('xmr', 'Mainnet')).toBeNull();
  expect(parseSupportInvoiceInput('btc', 'Mainnet<script>')).toBeNull();
  expect(parseSupportInvoiceInput('a'.repeat(13), 'Mainnet')).toBeNull();
});

test('migration drops vote and address tables but keeps trades', () => {
  const sql = readFileSync('migrations/0022_drop_vote_and_donation_addresses.sql', 'utf8');
  expect(sql).toMatch(/DROP TABLE IF EXISTS community_vote_ballots/i);
  expect(sql).toMatch(/DROP TABLE IF EXISTS donation_addresses/i);
  expect(sql).not.toMatch(/DROP TABLE IF EXISTS donation_trades/i);
});
```

In `tests/donation.test.ts`, replace old address-table tests with valid/invalid address tests and an `upsertDonationTrade` test using the existing fake D1 that asserts only `donation_trades` DDL is executed. In `tests/trocador.test.ts`, replace the old payout fixture with `DONATION_MONERO_ADDRESS` and assert generated invoice URLs contain the new address. In `tests/donationAddress.test.ts`, assert `groupMoneroAddress(DONATION_MONERO_ADDRESS)` returns non-empty parts and `moneroQrValue(DONATION_MONERO_ADDRESS)` starts with `monero:868Nd`. Add static assertions in `tests/supportDonation.test.ts` that `src/pages/admin/DonationPanel.tsx` is gone and `src/server/routes/public.ts` / `src/server/routes/admin.ts` do not define `GET /api/donation` or `/api/admin/donation` (`not.toMatch(/['"]\/api\/donation['"]/)` and `/['"]\/api\/admin\/donation['"]/`).

- [ ] **Step 2: Run tests to verify RED**

Run: `npx vitest run tests/supportDonation.test.ts tests/donation.test.ts tests/trocador.test.ts tests/donationAddress.test.ts`

Expected: FAIL because `src/shared/donation.ts`, migration `0022`, and simplified server exports do not exist yet.

- [ ] **Step 3: Implement shared contract and server simplification**

Create `src/shared/donation.ts` with the four exported values/functions and `parseSupportInvoiceInput` behavior: trim and lowercase `ticker`, trim `network`; reject empty/out-of-range values, ticker outside `^[a-z0-9]+$`, ticker `xmr`, and network outside `^[A-Za-z0-9][A-Za-z0-9 ._-]{1,31}$`; return normalized pair or `null`.

Update `src/server/donation.ts`:

- Keep `DonationEnv`, `validateMoneroAddress`, `upsertDonationTrade`, and `TrocadorTrade`/payload types needed by webhook handling.
- Delete `DONATION_COLUMNS`, address row/draft/public helpers, `parseDonationDraft`, `readDonationPayout`, `handleDonationPublic`, `serializeDonation`, and `donation_addresses` creation/alter logic.
- Rename schema helper to `ensureDonationTradesSchema`; create only `donation_trades` and its index, matching old migration `0017` columns; call it from `upsertDonationTrade`.

Update `src/services/donation.ts`: keep `DonationInvoice` and `donationService.createInvoice`; remove `DonationConfig`, `DonationAddresses`, `DonationDraft`, `get`, `getStored`, `save`, and `adminWrite` import.

Update `src/server/routes/public.ts`:

- Remove `GET /api/donation` and imports of `handleDonationPublic`/`readDonationPayout`.
- In `POST /api/donation/invoice`, use `DONATION_MONERO_ADDRESS` as the payout; validate it with `validateMoneroAddress` and return the existing unavailable response if invalid; keep `parseInvoiceRequest`, rate limit, webhook URL/key construction, `createAnonPayInvoice`, and response `{ invoice }`.
- Keep `POST /api/donation/webhook` behavior and `upsertDonationTrade` usage unchanged.

Update `src/server/routes/admin.ts` to remove `GET`/`PUT /api/admin/donation` handlers and donation-specific imports while leaving auth/admin routes intact. Delete `src/pages/admin/DonationPanel.tsx`; remove the `donation` category, imports, hook call, and content branch from `src/pages/admin/index.tsx` and any `AdminCat`/order union in `src/pages/admin/types.ts`.

Create `migrations/0022_drop_vote_and_donation_addresses.sql`:

```sql
-- Remove the ended funding vote and the retired D1 donation address storage.
-- Trocador trade records remain in donation_trades.
DROP TABLE IF EXISTS community_vote_ballots;
DROP TABLE IF EXISTS donation_addresses;
```

- [ ] **Step 4: Run targeted tests to verify GREEN**

Run: `npx vitest run tests/supportDonation.test.ts tests/donation.test.ts tests/trocador.test.ts tests/donationAddress.test.ts`

Expected: PASS (note: `tests/supportDonation.test.ts` route assertions for `/api/vote` are deferred to Task 2; only donation/admin assertions belong here).

- [ ] **Step 5: Commit**

```bash
git add src/shared/donation.ts migrations/0022_drop_vote_and_donation_addresses.sql src/services/donation.ts src/server/donation.ts src/server/routes/public.ts src/server/routes/admin.ts src/pages/admin/DonationPanel.tsx src/pages/admin/index.tsx src/pages/admin/types.ts tests/donation.test.ts tests/trocador.test.ts tests/donationAddress.test.ts tests/supportDonation.test.ts
git commit -m "feat: simplify donation backend around canonical XMR address"
```

---

### Task 2: Remove voting backend, schema bootstrap, and related tests

**Files:**

- Delete: `src/shared/communityVote.ts`
- Delete: `src/utils/communityVote.ts`
- Delete: `src/server/communityVoteServer.ts`
- Delete: `tests/communityVote.test.ts`
- Delete: `tests/voteErrorOrder.test.ts`
- Modify: `src/server/worker.ts`
- Modify: `src/server/routes/public.ts`
- Modify: `src/server/routes/admin.ts`
- Modify: `src/server/routes/userProfile.ts`
- Modify: `tests/supportRefactor.test.ts` (new)

**Interfaces:**

- Consumes: Task 1 route/server simplification; existing auth/rate-limit helpers in `worker.ts`.
- Produces: no `/api/vote`, `/api/vote/me`, `ensureCommunityVoteSchema`, or vote cleanup calls anywhere in runtime code; `tests/supportRefactor.test.ts` guards structural absence.

- [ ] **Step 1: Write failing structural test**

Create `tests/supportRefactor.test.ts`:

```ts
import { existsSync, readFileSync } from 'node:fs';

const gone = [
  'src/shared/communityVote.ts',
  'src/utils/communityVote.ts',
  'src/server/communityVoteServer.ts',
  'tests/communityVote.test.ts',
  'tests/voteErrorOrder.test.ts',
];
test('vote backend files are removed', () => {
  for (const file of gone) expect(existsSync(file)).toBe(false);
});
test('runtime routes no longer reference vote endpoints', () => {
  for (const file of [
    'src/server/worker.ts',
    'src/server/routes/public.ts',
    'src/server/routes/admin.ts',
    'src/server/routes/userProfile.ts',
  ]) {
    const src = readFileSync(file, 'utf8');
    expect(src).not.toMatch(/communityVote|community_vote|ensureCommunityVoteSchema|\/api\/vote/);
  }
});
```

- [ ] **Step 2: Run test to verify RED**

Run: `npx vitest run tests/supportRefactor.test.ts`

Expected: FAIL because vote files/routes still exist.

- [ ] **Step 3: Delete vote runtime code and update handlers**

Delete the five listed files. In `src/server/worker.ts`, remove `ensureCommunityVoteSchema` and community vote handler imports and delete the `GET /api/vote/me` and `POST /api/vote` route blocks with their rate limits. In `src/server/routes/public.ts`, remove the `/api/vote` GET handler and its import. In `src/server/routes/admin.ts` and `src/server/routes/userProfile.ts`, remove `ensureCommunityVoteSchema` imports and account-deletion vote row cleanup statements while preserving all other account deletion behavior.

- [ ] **Step 4: Run targeted and full tests to verify GREEN**

Run: `npx vitest run tests/supportRefactor.test.ts tests/supportDonation.test.ts`

Run: `npm test`

Expected: PASS for all remaining tests; no test imports deleted vote modules.

- [ ] **Step 5: Commit**

```bash
git add -A src/shared/communityVote.ts src/utils/communityVote.ts src/server/communityVoteServer.ts src/server/worker.ts src/server/routes/public.ts src/server/routes/admin.ts src/server/routes/userProfile.ts tests/communityVote.test.ts tests/voteErrorOrder.test.ts tests/supportRefactor.test.ts
git commit -m "refactor: remove community vote backend and schema bootstrap"
```

---

### Task 3: Replace vote page with Support page, routing, and translations

**Files:**

- Create: `src/pages/Support.tsx`
- Modify: `src/app/AppViews.tsx`, `src/app/useAccountFlows.ts`, `src/app/useAppShell.ts` (if needed)
- Modify: `src/hooks/useAppNavigation.ts`
- Modify: `src/pages/Home.tsx`, `src/pages/Settings.tsx`, `src/routes/lazyPages.ts`, `src/components/Doodle.tsx`
- Delete: `src/pages/CommunityVote.tsx`, `src/components/CommunityVotePrompt.tsx`
- Modify: `src/i18n/locales/en.ts`, `zh.ts`, `zh-TW.ts`, `ru.ts`, `uk.ts`
- Test: `tests/supportPage.test.ts` (new), `tests/translations.test.ts`

**Interfaces:**

- Consumes: `DONATION_MONERO_ADDRESS`, `DONATION_SPLIT`, `TROCADOR_NETWORKS`, `parseSupportInvoiceInput` from Task 1; `donationService.createInvoice`; `groupMoneroAddress`/`moneroQrValue`.
- Produces: view key `settings-support`; `Support` page component with `onBack: () => void`; Settings Support row always navigable; translations with `support.*` keys and no `vote.*` keys in the five supported locales.

- [ ] **Step 1: Write failing Support/routing/i18n tests**

Create `tests/supportPage.test.ts`:

```ts
import { existsSync, readFileSync } from 'node:fs';

test('vote page and prompt are gone and Support page exists', () => {
  expect(existsSync('src/pages/Support.tsx')).toBe(true);
  expect(existsSync('src/pages/CommunityVote.tsx')).toBe(false);
  expect(existsSync('src/components/CommunityVotePrompt.tsx')).toBe(false);
});

test('Support page is a no-login donation page with canonical address and Trocador', () => {
  const src = readFileSync('src/pages/Support.tsx', 'utf8');
  expect(src).toContain('DONATION_MONERO_ADDRESS');
  expect(src).toContain('moneroQrValue');
  expect(src).toContain('createInvoice');
  expect(src).toContain('support.');
  expect(src).not.toMatch(/communityVote|CommunityVote|\/api\/vote|donationService\.get|signIn|requireSignIn/);
});

test('app routing no longer references community vote', () => {
  for (const file of [
    'src/app/AppViews.tsx',
    'src/app/useAccountFlows.ts',
    'src/hooks/useAppNavigation.ts',
    'src/pages/Home.tsx',
    'src/pages/Settings.tsx',
    'src/routes/lazyPages.ts',
    'src/components/Doodle.tsx',
  ]) {
    const src = readFileSync(file, 'utf8');
    expect(src).not.toMatch(/CommunityVote|communityVote|settings-community|openCommunityVote|voteStatusAt/);
  }
  expect(readFileSync('src/hooks/useAppNavigation.ts', 'utf8')).toContain('settings-support');
});
```

Add to `tests/translations.test.ts` a loop over `['en','zh','zh-TW','ru','uk']` asserting every `support.*` key exists, no key starts with `vote.`, `settings.community` and `settings.support.value_open/value_closed` are absent, `settings.support.value` exists, and no translation value contains any old public address or `30/30/40`. Add the same key-set assertions for `ru`/`uk` against `en` (existing parity rules require exact key coverage).

- [ ] **Step 2: Run tests to verify RED**

Run: `npx vitest run tests/supportPage.test.ts tests/translations.test.ts`

Expected: FAIL because Support page and new keys do not exist and vote references remain.

- [ ] **Step 3: Implement Support page and app/routing/i18n changes**

Create `src/pages/Support.tsx` as a standalone, no-auth page using existing design tokens/components/icons and the old Monero/QR/Trocador UI patterns:

- Header/back button (`onBack`), title/intro/optional-donation copy.
- Costs section covering VPS, domain, Cloudflare/self-host (Workers Paid ~$5/month enough for login/DB), and development/testing AI token costs.
- Split section 40% @fantuanmtf (server costs), 40% @SweetSophia, 20% project development & maintenance, plus notice that the old vote/old allocation ended and donations no longer belong to the old project team; received by current maintainers (do not print old team name or old `30/30/40` numbers).
- Direct XMR card: QR from `moneroQrValue(DONATION_MONERO_ADDRESS)`, grouped address from `groupMoneroAddress`, copy button with copied feedback.
- Trocador card: BTC preset (`btc`/`Mainnet`), custom ticker/network fields with `TROCADOR_NETWORKS` datalist, `parseSupportInvoiceInput` validation with inline error, `createInvoice` loading/error states, open `invoice.url` safely (`window.open(url, '_blank', 'noopener,noreferrer')` with fallback `location.assign`), keep link to DONATE docs.
- Use only `support.*` and existing `settings.support.*` keys; no auth hooks/API vote calls.

Update app plumbing:

- `useAccountFlows.ts`: remove `communityVoteReturn`/`openCommunityVote`/`signInForCommunityVote` and narrow `signInReason` to `'share' | undefined`; update callers/types (`useAppShell.ts`, `AppViews.tsx`, `Home.tsx`, `Settings.tsx`) accordingly.
- `useAppNavigation.ts`: replace `settings-community` with `settings-support` in `ViewKey`, tab/order maps; remove vote status polling/interval, `voteOpen` nav-item insertion and badge logic. Keep `settings-support` navigable from Settings always.
- `lazyPages.ts`: replace `CommunityVote` lazy export with `Support`; `Doodle.tsx` map `'settings-support'` to heart.
- `AppViews.tsx`: route `settings-support` to `Support` with `onBack={() => handleViewChange('settings')}` (adapt actual back handler); remove vote props/rendering and prompt. Remove `settings-support` from bottom-tab filtering like old settings subpage.
- `Home.tsx`: remove `CommunityVotePrompt` import, vote props, and prompt render.
- `Settings.tsx`: remove `voteStatusAt`/`voteClosed` state; Support row always shown with `settings.support.value` and `onNavigateToSupport` callback.
- `translations`: in the five locales replace `vote.*` and old support state keys with the new key set:
  `support.title`, `support.intro`, `support.optional`, `support.costs.title`, `support.costs.vps`, `support.costs.domain`, `support.costs.cloudflare`, `support.costs.development`, `support.split.title`, `support.split.fantuanmtf`, `support.split.sophia`, `support.split.project`, `support.split.notice`, `support.xmr.title`, `support.xmr.copy`, `support.xmr.copied`, `support.xmr.note`, `support.trocador.title`, `support.trocador.description`, `support.trocador.bitcoin`, `support.trocador.custom`, `support.trocador.ticker`, `support.trocador.network`, `support.trocador.submit`, `support.trocador.submitting`, `support.trocador.invalid`, `support.trocador.error`, `support.trocador.note`, `support.footer`, plus `settings.support.value`. Keep existing `settings.section.support` and `settings.support.title` values. Remove old `vote.*`, `settings.community`, `settings.support.value_open`, `settings.support.value_closed`; only remove `list.sep` if no remaining caller uses it (grep first). Preserve ru/uk exact English key parity and keep ja/ko/tr/yue fallback mode unchanged.

- [ ] **Step 4: Run tests to verify GREEN**

Run: `npx vitest run tests/supportPage.test.ts tests/supportRefactor.test.ts tests/supportDonation.test.ts tests/translations.test.ts tests/donation.test.ts tests/trocador.test.ts`

Run: `npm test`

Expected: PASS for all tests.

- [ ] **Step 5: Commit**

```bash
git add src/pages/Support.tsx src/pages/CommunityVote.tsx src/components/CommunityVotePrompt.tsx src/app src/hooks/useAppNavigation.ts src/pages/Home.tsx src/pages/Settings.tsx src/routes/lazyPages.ts src/components/Doodle.tsx src/i18n/locales/en.ts src/i18n/locales/zh.ts src/i18n/locales/zh-TW.ts src/i18n/locales/ru.ts src/i18n/locales/uk.ts tests/supportPage.test.ts tests/translations.test.ts
git commit -m "feat: replace funding vote with support page"
```

---

### Task 4: Clean active documentation, wiki, changelog, and address references

**Files:**

- Delete: `docs/community-vote.md`
- Modify: `README.md`, `docs/README.zh-CN.md`
- Modify: `docs/DONATE.md`, `docs/DONATE.zh-CN.md`
- Modify: `docs/MIGRATION.md`, `docs/MIGRATION.zh-CN.md`, `wiki/Migration.md`
- Modify: `wiki/_Footer.md`, `wiki/Home.md`, `wiki/_Sidebar.md`, `wiki/Architecture.md`, `wiki/Developers.md`, `wiki/Usage.md`, `wiki/Deployment-Cloudflare.md`, `wiki/Deployment-VPS.md`
- Modify: `docs/AI-GUIDE.md`, `docs/CHANGELOG.md`
- Test: `tests/supportDocs.test.ts` (new)

**Interfaces:**

- Consumes: Task 1–3 removed routes/features and final canonical address/split copy.
- Produces: active docs describe Support page, static XMR-only donation address (new address), current 40/40/20 split, migration `0022` (23 migrations total), no old vote/old addresses/old team allocation; historical exemptions untouched.

- [ ] **Step 1: Write failing docs audit test**

Create `tests/supportDocs.test.ts`:

```ts
import { existsSync, readFileSync } from 'node:fs';

const oldAddresses = [
  '83cW4PFAGbjT1RiP1q5HG2gcKWqZXG4DRGcyXvPDBzUmVxMi6LgXZGjZn8hLp6CT6hCzysxyiS6H9Ss8JqQGqmKE9neYCm9',
  '83SY3c9josvFA3CUQJpfUpe3KWkjxYUJT9EoWPwEGmUe4fmR5Yy7gvafGu73TBP21ajQ7XCNMHi9F8FVmcwvLBJDG7N8xkq',
  '86556jrJs9JVCV3j1VGpw8HdkMdd4q2JFN7pTaASh7z2NYRCLeRRDjxWtAoyZhyNqVEvNicjHte4AdPCbKtMARZtKJzbSER',
  '86fnX9pg9VqD5SjJNDjbxKemf5wEvHz7mDojKztJyov8PVKCGVeC7QKijLQrb9QT7KabaXhXFn3HoPbDvWAk6dYrUBgB9p5',
  'bc1qdgfj0rm0tguna4nk36lxmeq45h59hscusrthk2',
];
const activeDocs = [
  'README.md',
  'docs/README.zh-CN.md',
  'docs/DONATE.md',
  'docs/DONATE.zh-CN.md',
  'docs/MIGRATION.md',
  'docs/MIGRATION.zh-CN.md',
  'wiki/Migration.md',
  'wiki/_Footer.md',
  'wiki/Home.md',
  'wiki/_Sidebar.md',
  'wiki/Architecture.md',
  'wiki/Developers.md',
  'wiki/Usage.md',
  'wiki/Deployment-Cloudflare.md',
  'wiki/Deployment-VPS.md',
  'docs/AI-GUIDE.md',
];

test('old vote doc is gone and active docs are clean', () => {
  expect(existsSync('docs/community-vote.md')).toBe(false);
  for (const file of activeDocs) {
    const text = readFileSync(file, 'utf8');
    for (const address of oldAddresses) expect(text).not.toContain(address);
    expect(text).not.toMatch(/\/api\/vote|\/api\/admin\/donation|30\/30\/40|30%\/30%\/40%/);
  }
  expect(readFileSync('docs/DONATE.md', 'utf8')).toContain(
    '868Nd59CYJhdBh1E2An4b99BffG99PBxL8tU9PDU3PxWeLAebFgSahD1kqw3t8PafDF48FTN9UF5Sfj3WpYdHkPxEMdShJJ',
  );
  expect(readFileSync('docs/AI-GUIDE.md', 'utf8')).toMatch(/0022|23/);
  expect(readFileSync('docs/CHANGELOG.md', 'utf8')).toMatch(/Unreleased/);
});
```

- [ ] **Step 2: Run test to verify RED**

Run: `npx vitest run tests/supportDocs.test.ts`

Expected: FAIL because old docs/addresses/migration references remain.

- [ ] **Step 3: Update active docs and wiki**

- Rewrite `README.md` / `docs/README.zh-CN.md` donation sections: only new XMR address, no BTC/old XMR, current 40/40/20 split, optional/no feature paywall, costs including VPS/domain/Cloudflare/development AI tokens, note old vote ended and donations go to current maintainers (not old team). Remove historical vote split sentence.
- Rewrite `docs/DONATE.md` / `DONATE.zh-CN.md`: new XMR direct address, Trocador for other coins, 40/40/20 split, old vote/allocation ended + no old team ownership, optional/no paywall, Workers Paid ~$5/month note; delete old addresses and old 30/30/40 text.
- Update `docs/MIGRATION.md`, `MIGRATION.zh-CN.md`, `wiki/Migration.md`: replace any old donation addresses with new XMR, remove old 30/30/40/old vote ownership claims, add note that migration `0022` removes old vote/address tables while keeping `donation_trades`.
- Replace all donation addresses in `wiki/_Footer.md` with new XMR only; remove BTC/old addresses.
- Update `docs/AI-GUIDE.md`: page list Support (`settings-support`/`src/pages/Support.tsx`), remove vote modules/API tables and Admin Donation references, keep invoice/webhook endpoints, update migrations count to `0000`–`0022` (23).
- Update `wiki/Home.md`, `_Sidebar.md`, `Architecture.md`, `Developers.md`, `Usage.md`, `Deployment-Cloudflare.md`, `Deployment-VPS.md`: remove vote/old Admin Donation/`GET /api/donation`/vote API references, update migration count to 23, describe Support page/static XMR address, preserve historical files listed in Global Constraints.
- Add Unreleased entry in `docs/CHANGELOG.md` describing Support page, vote removal, canonical XMR-only address, migration `0022`; leave ≤1.6.0 history untouched.
- Delete `docs/community-vote.md`.

- [ ] **Step 4: Run audit test and Prettier check**

Run: `npx vitest run tests/supportDocs.test.ts`

Run: `npx prettier --check README.md docs/README.zh-CN.md docs/DONATE.md docs/DONATE.zh-CN.md docs/MIGRATION.md docs/MIGRATION.zh-CN.md wiki/Migration.md wiki/_Footer.md wiki/Home.md wiki/_Sidebar.md wiki/Architecture.md wiki/Developers.md wiki/Usage.md wiki/Deployment-Cloudflare.md wiki/Deployment-VPS.md docs/AI-GUIDE.md docs/CHANGELOG.md tests/supportDocs.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add docs/community-vote.md README.md docs/README.zh-CN.md docs/DONATE.md docs/DONATE.zh-CN.md docs/MIGRATION.md docs/MIGRATION.zh-CN.md docs/AI-GUIDE.md docs/CHANGELOG.md wiki tests/supportDocs.test.ts
git commit -m "docs: document support page and clean old vote references"
```

---

### Task 5: Full verification, audit, and PR

**Files:**

- Verify all changed files; fix only issues found and commit with `chore: finalize support page refactor` if needed.

- [ ] **Step 1: Run full verification**

Run:

```bash
npm run format:check
npx tsc --noEmit
npm test
npm run build
```

Expected: all PASS. If Playwright environment supports it, optionally run targeted E2E; otherwise record limitation; do not claim E2E passed unless it ran.

- [ ] **Step 2: Audit active source/docs**

Run:

```bash
rg -n "83cW4PFAGbjT1RiP1q5HG2gcKWqZXG4DRGcyXvPDBzUmVxMi6LgXZGjZn8hLp6CT6hCzysxyiS6H9Ss8JqQGqmKE9neYCm9|83SY3c9josvFA3CUQJpfUpe3KWkjxYUJT9EoWPwEGmUe4fmR5Yy7gvafGu73TBP21ajQ7XCNMHi9F8FVmcwvLBJDG7N8xkq|86556jrJs9JVCV3j1VGpw8HdkMdd4q2JFN7pTaASh7z2NYRCLeRRDjxWtAoyZhyNqVEvNicjHte4AdPCbKtMARZtKJzbSER|86fnX9pg9VqD5SjJNDjbxKemf5wEvHz7mDojKztJyov8PVKCGVeC7QKijLQrb9QT7KabaXhXFn3HoPbDvWAk6dYrUBgB9p5|bc1qdgfj0rm0tguna4nk36lxmeq45h59hscusrthk2|bc1qpx|/api/vote|/api/admin/donation|settings-community|CommunityVote" --glob '!node_modules' --glob '!dist' .
```

Inspect every hit: allowed only in exempt historical files listed in Global Constraints, migration history (`0013`/`0016`/`0017`), or migration `0022` drop statements. Fix any active leaks and rerun tests/format/typecheck/build.

- [ ] **Step 3: Push branch and create PR**

Run:

```bash
git push -u origin feat/community-funding-page
gh pr create --base main --title "feat: replace funding vote with support page" --body-file <(cat <<'EOF'
## Summary
- Remove ended funding vote UI/backend/API/schema and admin donation config.
- Add permanent Support page explaining VPS/domain/Cloudflare/AI costs, current 40/40/20 split, and current-maintainer ownership.
- Use canonical XMR-only donation address for direct donations and Trocador payouts; add migration 0022 dropping old vote/address tables while keeping donation trades.
- Clean active docs/wiki/translations/tests. Trocador live API was verified previously returning HTTP 200 with the new payout address.

## Tests
- `npm run format:check`
- `npx tsc --noEmit`
- `npm test`
- `npm run build`
EOF
)
```

Expected: branch pushed via SSH origin and PR URL created; do not merge, deploy, mutate production D1, or publish wiki.

- [ ] **Step 4: Report**

Report changed areas, migration behavior, test/build results, any skipped verification, Trocador live check result, and PR link. Do not claim production cleanup/deployment was executed.
