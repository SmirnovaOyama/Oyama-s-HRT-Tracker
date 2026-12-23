# Recent merged changes

This is a transparency report for the last 40 merged pull requests. It is a
factual index, not a security audit, a release note, or a claim that every change
is equally important.

> **Current release:** `v1.6.0` (2026-12-07) is the latest published stable
> release. It includes the 1.6 security and data work, the in-app HRT guide, the
> donation-card redesign, and the post-quantum migration and Tor/I2P
> compatibility work (#357). Deployments pin `v1.6.0`; `main` may carry
> unreleased post-1.6.0 changes, which this report also includes because it
> lists the 40 newest merged pull requests. See pull request #359,
> `docs/CHANGELOG.md`, and `docs/AI-GUIDE.md` for scope.

- **Snapshot:** 2026-12-15
- **Window:** 2026-11-18 to 2026-12-14 (UTC)
- **Pull requests:** #324 to #376, 40 merged
- **Source:** GitHub pull request list, `state=merged`, sorted by merge time
- **Excluded:** pull requests closed without merging, drafts, and direct commits
  that never had a pull request

Only merged pull requests are listed. A closed or abandoned pull request is not
evidence of a change to the app, so it is out of scope for this report.

## At a glance

| Measure         | Value                                             |
| --------------- | ------------------------------------------------- |
| Merged PRs      | 40                                                |
| Authors         | @SmirnovaOyama 21, @fantuanmtf 16, @SweetSophia 3 |
| Feature work    | 10                                                |
| Fixes           | 14                                                |
| Documentation   | 3                                                 |
| Security-tagged | 2                                                 |
| Release         | 3                                                 |
| Chores          | 3                                                 |
| Refactors       | 3                                                 |
| Performance     | 2                                                 |
| Date range      | 2026-11-18 to 2026-12-14                          |

The type column is a light classification from the pull request title and scope.
It is not a review verdict. A fix can be security-relevant without carrying a
`security` prefix, and a documentation change can describe a security control.

## Security-relevant changes

The following merged changes are worth reading together with
[Security-Researchers](Security-Researchers). The list is based on titles and
touched areas, not on a fresh audit.

- **Post-quantum transition and Tor/I2P compatibility (#357):** adds versioned
  encryption envelope v2 for cloud backups and export files, optional hybrid
  ML-DSA-65 authentication on top of the existing P-256 `hrt/1` device identity
  (with no silent downgrade and migration `0020_hrt_device_pq.sql`), and
  compatibility fallbacks for browsers without `CompressionStream` or
  `DecompressionStream`. It also fixes the scope-handshake race when switching
  accounts. Health payloads remain AES-256-GCM; the change does not replace
  AES/PBKDF2, passkeys, OpenPGP, or the TLS PKI, and Tor/I2P transport is not
  post-quantum.
- **Dependency advisories and desktop stack (#340, #341):** #340 overrides
  `minimatch` to close GHSA-g3hv-75wg-m249. #341 upgrades the Tauri desktop
  stack to 2.x and removes `rand`; the `glib` advisory is only partially
  addressed, so do not treat that dependency line as fully fixed by this PR.
- **Import and account data safety (#342, #353):** #353 keeps replacement
  imports from wiping the active HRT mode. #342 makes sign-out ask whether to
  keep the account's local records on the device or remove them after showing
  the record count and backup state.
- **Offline and bundle surface (#325, #332, #334):** #332 limits the install
  precache to the app shell and keeps `/api` out of Cache Storage; #334 keeps a
  lazy `index` chunk from being mistaken for the entry; #325 splits page bundles
  by route so unvisited pages are not fetched at startup.
- **Type safety and model/backup fixes (#324, #355, #363, #371, #373):** #324
  enables TypeScript strict mode across the app and Worker. #355 fixes
  bicalutamide dose and What-if bugs and adds plan hold time, half-day rhythms,
  and a forecast toggle. #363 applies fitted estradiol clearance to Overview
  forecasts; #373 preserves newer calibration settings and their original
  modification time when merging complete backups; #371 preserves a custom
  sublingual absorption fraction when editing a plan.
- **In-app HRT guide (#344, #345, #346):** adds the in-app HRT guide (English,
  Russian, and Simplified Chinese, with the medical disclaimer and cited
  sources) and merges the missing safety sections.

## Merged pull requests

| Date (UTC) | Pull request                                                           | Author         | Type     | Change                                                                                             |
| ---------- | ---------------------------------------------------------------------- | -------------- | -------- | -------------------------------------------------------------------------------------------------- |
| 2026-12-14 | [#376](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/376) | @SmirnovaOyama | fix      | Draw the Overview snowwoman a size smaller                                                         |
| 2026-12-14 | [#375](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/375) | @SmirnovaOyama | feat     | Compact the Overview's estimate label and add a pixel snowwoman                                    |
| 2026-12-14 | [#368](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/368) | @SmirnovaOyama | fix      | Stop pages bouncing past their edges on phones                                                     |
| 2026-12-13 | [#374](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/374) | @SmirnovaOyama | docs     | Add update log entries for Sophie's fixes                                                          |
| 2026-12-13 | [#363](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/363) | @SweetSophia   | fix      | 概览预测沿用拟合的雌二醇清除率                                                                     |
| 2026-12-13 | [#373](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/373) | @SweetSophia   | fix      | 合并完整备份时保留较新的校准设置及其原始修改时间                                                   |
| 2026-12-13 | [#371](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/371) | @SweetSophia   | fix      | 编辑用药计划时保留自定义舌下含服吸收比例                                                           |
| 2026-12-12 | [#367](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/367) | @SmirnovaOyama | fix      | Keep the title bar's snow going across page changes                                                |
| 2026-12-12 | [#366](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/366) | @SmirnovaOyama | feat     | Let users choose what the saved image shows, with a live preview                                   |
| 2026-12-12 | [#364](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/364) | @SmirnovaOyama | chore    | Take down the Transparency page                                                                    |
| 2026-12-12 | [#365](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/365) | @SmirnovaOyama | fix      | Keep the Christmas lights still when the page changes                                              |
| 2026-12-07 | [#360](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/360) | @SmirnovaOyama | chore    | Tidy up after 1.6.0: Traditional Chinese, wording, update log                                      |
| 2026-12-07 | [#359](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/359) | @fantuanmtf    | release  | release: 1.6.0 — final release                                                                     |
| 2026-12-06 | [#357](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/357) | @fantuanmtf    | security | feat(security): rc9 post-quantum migration and Tor/I2P compatibility                               |
| 2026-12-06 | [#356](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/356) | @SmirnovaOyama | fix      | Move the Forecast chip under the chart so the title shows in full                                  |
| 2026-12-06 | [#355](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/355) | @SmirnovaOyama | fix      | Fix bicalutamide dose and What-if bugs, add plan hold time, half-day rhythms and a forecast toggle |
| 2026-12-04 | [#354](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/354) | @SmirnovaOyama | feat     | Draw the saved Overview picture for a still image                                                  |
| 2026-12-03 | [#353](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/353) | @fantuanmtf    | fix      | fix(import): prevent replacement imports from wiping the active mode                               |
| 2026-12-03 | [#352](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/352) | @fantuanmtf    | release  | Release 1.6 RC8.5: rc checkpoint                                                                   |
| 2026-12-03 | [#350](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/350) | @fantuanmtf    | release  | Release 1.6 RC8: donation card redesign + HRT guide sync                                           |
| 2026-12-03 | [#351](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/351) | @SmirnovaOyama | feat     | Keep UI text from being selected, like a native app                                                |
| 2026-12-03 | [#349](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/349) | @SmirnovaOyama | feat     | Add an update log under Settings, About                                                            |
| 2026-12-03 | [#348](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/348) | @SmirnovaOyama | feat     | Christmas: pixel cats wear Santa hats, with pixel lights and a little snow in each title bar       |
| 2026-12-02 | [#346](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/346) | @SmirnovaOyama | feat     | feat(guide): add the in-app HRT guide                                                              |
| 2026-12-02 | [#345](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/345) | @fantuanmtf    | docs     | content: merge missing HRT safety sections                                                         |
| 2026-12-02 | [#344](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/344) | @SmirnovaOyama | feat     | feat(guide): add an in-app HRT guide (1.6.0-rc.6)                                                  |
| 2026-12-02 | [#343](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/343) | @SmirnovaOyama | feat     | feat: operate HRT Tracker as Oyama Journal is operated                                             |
| 2026-12-01 | [#342](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/342) | @SmirnovaOyama | fix      | fix(ux): one-tap list picker, a sign-out that asks first, no warning sign                          |
| 2026-11-30 | [#341](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/341) | @fantuanmtf    | fix      | fix(deps): upgrade Tauri desktop stack to 2.x (rand removed, glib partial)                         |
| 2026-11-30 | [#340](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/340) | @fantuanmtf    | security | fix(deps): override minimatch to close GHSA-g3hv-75wg-m249                                         |
| 2026-11-25 | [#335](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/335) | @fantuanmtf    | docs     | docs: refresh architecture, wiki, and contributor guides                                           |
| 2026-11-25 | [#334](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/334) | @fantuanmtf    | fix      | fix(pwa): keep lazy index chunks out of the precache                                               |
| 2026-11-25 | [#333](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/333) | @fantuanmtf    | refactor | refactor(admin): split admin page into focused panels                                              |
| 2026-11-25 | [#332](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/332) | @fantuanmtf    | perf     | perf(pwa): precache only the app shell                                                             |
| 2026-11-25 | [#331](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/331) | @fantuanmtf    | refactor | refactor(app): split app shell into focused modules                                                |
| 2026-11-25 | [#330](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/330) | @fantuanmtf    | refactor | refactor(i18n): split translations into locale modules                                             |
| 2026-11-19 | [#328](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/328) | @SmirnovaOyama | feat     | Animate changing home readings with soft vertical motion                                           |
| 2026-11-19 | [#326](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/326) | @SmirnovaOyama | fix      | Fix transparency center layout and registration times                                              |
| 2026-11-18 | [#325](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/325) | @fantuanmtf    | perf     | perf(web): split page bundles by route                                                             |
| 2026-11-18 | [#324](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/324) | @fantuanmtf    | chore    | chore(types): enable TypeScript strict mode                                                        |

## How to refresh this page

The table is generated from GitHub, not maintained by hand. From a checkout with
`gh` authenticated:

```bash
gh pr list --repo SmirnovaOyama/Oyama-s-HRT-Tracker \
  --state merged --limit 100 \
  --json number,title,mergedAt,author,url \
  --jq 'sort_by(.mergedAt) | reverse | .[0:40]'
```

Take the 40 newest entries, keep the same columns, and update the snapshot date
and window. Do not include a pull request that was closed without merging, even
if its title looks important. If a change was made directly on `main` without a
pull request, say so in the release notes rather than inventing a row for it.

## What this page does not claim

- It does not claim that every change was independently reviewed or tested.
- It does not claim that the listed security changes are the only ones that
  matter; use the security advisory and `docs/CHANGELOG.md` for the canonical record.
- It does not rank contributors. Pull request counts are not a measure of work,
  and many changes arrive through review, testing, translation, and design.
- It does not replace the release notes or the commit log.

Related pages: [Home](Home), [Developers](Developers),
[Security-Researchers](Security-Researchers), [Security](Security).
