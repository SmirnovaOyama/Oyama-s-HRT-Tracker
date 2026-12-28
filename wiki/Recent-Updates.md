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

- **Snapshot:** 2026-12-27
- **Window:** 2026-12-03 to 2026-12-25 (UTC)
- **Pull requests:** #351 to #404, 40 merged
- **Source:** GitHub pull request list, merged pull requests, sorted by merge time
- **Excluded:** pull requests closed without merging, drafts, and direct commits
  that never had a pull request
- **Historical links:** pull request links below point to the former upstream
  repository at the snapshot date and are preserved as historical facts; the
  current canonical repository is
  [fantuanmtf/Transgender-HRT-Tracker](https://github.com/fantuanmtf/Transgender-HRT-Tracker)
  (see [Migration](Migration))

Only merged pull requests are listed. A closed or abandoned pull request is not
evidence of a change to the app, so it is out of scope for this report.

## At a glance

| Measure         | Value                                            |
| --------------- | ------------------------------------------------ |
| Merged PRs      | 40                                               |
| Authors         | @SmirnovaOyama 26, @fantuanmtf 9, @SweetSophia 5 |
| Feature work    | 11                                               |
| Fixes           | 16                                               |
| Documentation   | 3                                                |
| Security-tagged | 4                                                |
| Refactors       | 2                                                |
| Chores          | 3                                                |
| Release         | 1                                                |
| Date range      | 2026-12-03 to 2026-12-25                         |

The type column is a light classification from the pull request title and scope.
It is not a review verdict. A fix can be security-relevant without carrying a
`security` prefix, and a documentation change can describe a security control.

## Security-relevant changes

The following merged changes are worth reading together with
[Security-Researchers](Security-Researchers). The list is based on titles and
touched areas, not on a fresh audit. Items after the `v1.6.0` tag are
unreleased on `main` as of the snapshot.

- **Remaining security review gaps (#361, unreleased):** closes remaining
  security review gaps identified after the 1.6 work.
- **Dependency patches (#377, unreleased):** patches vulnerable npm and Rust
  lockfile packages.
- **Passkey confirmation for security changes (#396, unreleased):** lets a
  passkey confirm password changes, adding or removing a passkey, new backup
  codes, enabling an authenticator, account deletion, and approving a new
  device. Backup codes remain available on the same screens.
- **Passkey flow hardening (#402, unreleased):** hardens passkey flows and
  refreshes vulnerable development dependencies.
- **Dose reminders (#403, unreleased):** adds anonymous reminder subscriptions
  in `reminder_devices` (push endpoint, key hash, and times; no account link or
  health data) and payload-free Web Push notifications. See
  [Security](Security) and [PRIVACY.md](../docs/PRIVACY.md#dose-reminders).
- **Backup, sync, and simulation safety (#379, #385, #378, #393, #404):**
  preserves plan timestamps when a merge adds no plan items, requires a fresh
  preview before merging changed backup results, keeps newer records past sync
  tombstones and prunes expired ones, stops `runSimulation` options set to
  `false` or `null` from switching a model on, and fixes two dosing-route bugs
  while merging duplicated curve readers.

## Merged pull requests

| Date (UTC) | Pull request                                                           | Author         | Type     | Change                                                                                             |
| ---------- | ---------------------------------------------------------------------- | -------------- | -------- | -------------------------------------------------------------------------------------------------- |
| 2026-12-25 | [#404](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/404) | @SmirnovaOyama | fix      | Fix two dosing-route bugs and merge the duplicated curve readers                                   |
| 2026-12-25 | [#403](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/403) | @SmirnovaOyama | feat     | Add dose reminders and a custom target range                                                       |
| 2026-12-22 | [#402](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/402) | @fantuanmtf    | security | Harden passkey flows and refresh vulnerable dev dependencies                                       |
| 2026-12-22 | [#401](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/401) | @SmirnovaOyama | feat     | Add a year in review                                                                               |
| 2026-12-21 | [#399](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/399) | @SmirnovaOyama | feat     | Show how far the level curve typically sits from your labs                                         |
| 2026-12-20 | [#398](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/398) | @SmirnovaOyama | feat     | feat(export): set the PDF report in the app's design                                               |
| 2026-12-20 | [#397](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/397) | @SmirnovaOyama | chore    | Use a formal register in every language                                                            |
| 2026-12-20 | [#396](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/396) | @SmirnovaOyama | security | Let a passkey confirm password changes and other security changes                                  |
| 2026-12-20 | [#395](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/395) | @SmirnovaOyama | fix      | Stop the double slide after an edge swipe back on iPhone                                           |
| 2026-12-19 | [#394](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/394) | @SmirnovaOyama | feat     | Add a note about Douyin to the Save as image page                                                  |
| 2026-12-17 | [#393](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/393) | @SmirnovaOyama | fix      | fix(domain): runSimulation options set to false or null no longer switch a model on                |
| 2026-12-17 | [#388](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/388) | @SmirnovaOyama | refactor | refactor: shorten the repository root further                                                      |
| 2026-12-16 | [#390](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/390) | @SmirnovaOyama | docs     | docs: no AI co-author or "Generated with" lines in commits and PRs                                 |
| 2026-12-16 | [#387](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/387) | @SmirnovaOyama | refactor | refactor: tidy the repository root                                                                 |
| 2026-12-16 | [#382](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/382) | @fantuanmtf    | docs     | docs: refresh wiki and guides for v1.6.0                                                           |
| 2026-12-16 | [#361](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/361) | @fantuanmtf    | security | Close remaining security review gaps                                                               |
| 2026-12-16 | [#378](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/378) | @fantuanmtf    | fix      | fix(sync): keep newer records past tombstones and prune expired ones                               |
| 2026-12-16 | [#385](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/385) | @SweetSophia   | fix      | 修复完整备份合并时可能跳过校准确认的问题                                                           |
| 2026-12-16 | [#381](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/381) | @SweetSophia   | fix      | 修复前向校准在化验生效时的概览预测起点                                                             |
| 2026-12-16 | [#377](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/377) | @fantuanmtf    | security | fix(deps): patch vulnerable npm and Rust lockfile packages                                         |
| 2026-12-16 | [#379](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/379) | @fantuanmtf    | fix      | fix(backup): keep plan timestamp when merge adds no plan items                                     |
| 2026-12-15 | [#386](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/386) | @fantuanmtf    | feat     | feat(pk): add deterministic 200k-run stress suite and accuracy plots                               |
| 2026-12-15 | [#384](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/384) | @fantuanmtf    | feat     | feat(pk): add PubMed literature validation baseline                                                |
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
| 2026-12-06 | [#356](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/356) | @SmirnovaOyama | fix      | Move the Forecast chip under the chart so the title shows in full                                  |
| 2026-12-06 | [#355](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/355) | @SmirnovaOyama | fix      | Fix bicalutamide dose and What-if bugs, add plan hold time, half-day rhythms and a forecast toggle |
| 2026-12-04 | [#354](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/354) | @SmirnovaOyama | feat     | Draw the saved Overview picture for a still image                                                  |
| 2026-12-03 | [#351](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/pull/351) | @SmirnovaOyama | feat     | Keep UI text from being selected, like a native app                                                |

## How to refresh this page

The table is generated from GitHub, not maintained by hand. From a checkout with
`gh` authenticated:

```bash
gh pr list --repo fantuanmtf/Transgender-HRT-Tracker \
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
