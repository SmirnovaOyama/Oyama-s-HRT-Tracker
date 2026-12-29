# Project migration

Oyama's HRT Tracker is now **Transgender HRT Tracker**. The canonical repository is [`fantuanmtf/Transgender-HRT-Tracker`](https://github.com/fantuanmtf/Transgender-HRT-Tracker). The old hosted site `hrt.mahiro.uk` is closed and offers only a data download; no new official hosted instance or domain is live (`trans-core.de` is not claimed active). The independent Tools repository remains [`xunxunProjects/Oyama-s-HRT-Tracker-Tools`](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker-Tools) and is displayed as **HRT Tracker Tools**; it has not been renamed.

Full guides: [`docs/MIGRATION.md`](https://github.com/fantuanmtf/Transgender-HRT-Tracker/blob/main/docs/MIGRATION.md) (English) and [`docs/MIGRATION.zh-CN.md`](https://github.com/fantuanmtf/Transgender-HRT-Tracker/blob/main/docs/MIGRATION.zh-CN.md) (Chinese).

At the time of writing (2026-12-29), the renamed repository has no published release yet; check the canonical [releases page](https://github.com/fantuanmtf/Transgender-HRT-Tracker/releases). Issues are disabled; use pull requests or the private security advisory flow. Older repository links may redirect to the historical upstream `SmirnovaOyama/Oyama-s-HRT-Tracker`.

## 中文摘要

Oyama's HRT Tracker 已更名为 **Transgender HRT Tracker**，规范仓库为 [`fantuanmtf/Transgender-HRT-Tracker`](https://github.com/fantuanmtf/Transgender-HRT-Tracker)。原托管站点 `hrt.mahiro.uk` 已关闭，仅提供数据下载；目前没有新的官方托管实例或正式域名（`trans-core.de` 尚未启用）。独立 Tools 仓库没有更名，仍是 [`xunxunProjects/Oyama-s-HRT-Tracker-Tools`](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker-Tools)，显示为 **HRT Tracker Tools**。

完整说明见 [`docs/MIGRATION.zh-CN.md`](https://github.com/fantuanmtf/Transgender-HRT-Tracker/blob/main/docs/MIGRATION.zh-CN.md)，英文版见 [`docs/MIGRATION.md`](https://github.com/fantuanmtf/Transgender-HRT-Tracker/blob/main/docs/MIGRATION.md)。截至 2026-12-29，新仓库还没有已发布版本，请查看规范 [Releases 页面](https://github.com/fantuanmtf/Transgender-HRT-Tracker/releases)。仓库已关闭 Issues，请通过 Pull Request 参与，漏洞使用私密安全公告渠道。旧仓库链接可能重定向到历史上游 `SmirnovaOyama/Oyama-s-HRT-Tracker`。

**备份格式警告：** 旧版本应用（截至并包括 1.6.0）以及当前的 Tools 客户端 `hrt-cold`、`hrt-tool` 只接受旧格式 `oyama-hrt-complete-backup`；新导出使用 `transgender-hrt-complete-backup`，在这些客户端支持前请保留旧格式备份。详见 BTV-20。

## Identifier map

| Area                                  | Before                                               | After                                                                         | Notes                                                                  |
| ------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Project name                          | Oyama's HRT Tracker                                  | Transgender HRT Tracker                                                       | Use the new name everywhere                                            |
| npm package / Cargo package           | `oyama-s-hrt-tracker` / `hrt-tracker`                | `transgender-hrt-tracker` / `hrt-tracker`                                     | Cargo package stays `hrt-tracker`                                      |
| Tauri identifier                      | `com.smirnovayama.hrttracker`                        | `com.fantuanmtf.transgenderhrttracker`                                        | Desktop WebView data directory changes; migrate with a complete backup |
| CSS tokens file                       | `src/styles/oyama-tokens.css`                        | `src/styles/transgender-hrt-tokens.css`                                       | Source-file rename only                                                |
| ICS PRODID / UID suffix               | `-//Oyama Tracker//Plan//EN`, `@oyama-tracker`       | `-//Transgender HRT Tracker//Plan//EN`, `@transgender-hrt-tracker`            | Re-export plans; old events are not rewritten                          |
| Exported filenames                    | `oyama-tracker-*`, `oyama-plan.ics`                  | `transgender-hrt-tracker-*`, `transgender-hrt-plan.ics`                       | Includes images and calendar exports                                   |
| Complete backup format                | `oyama-hrt-complete-backup`                          | `transgender-hrt-complete-backup`                                             | New exports use the new format; legacy backups remain importable       |
| Docker project / container / service  | `oyama-hrt` / `hrt-tracker`                          | `transgender-hrt-tracker`                                                     | Reuse `./data:/data`; never delete the data directory                  |
| Docker images                         | `hrt-tracker:local`, old GHCR path                   | `transgender-hrt-tracker:local`, `ghcr.io/fantuanmtf/transgender-hrt-tracker` | New repository derives the GHCR path automatically                     |
| Cloudflare Worker / D1 / R2 resources | `hrt-tracker`, `hrt-tracker-prod`, `mahiro-contents` | Unchanged                                                                     | Existing deployment resource names, IDs, and bindings are preserved    |

## Key migration steps

### Browser / web app

- Local data stays in place: `localStorage` and IndexedDB keys did not change, including `oyama-picture-options`.
- Exporting writes the new `transgender-hrt-complete-backup` format. Importing accepts both the new format and legacy `oyama-hrt-complete-backup` (with the legacy account-tag derivation), so old backups still classify same/other accounts correctly.
- The next export after importing an old backup upgrades the file to the new format.
- **Compatibility warning:** older app versions (up to and including 1.6.0) and the current Tools clients `hrt-cold` and `hrt-tool` accept only the legacy `oyama-hrt-complete-backup` format. Keep a legacy-format export before upgrading if you rely on them; see BTV-20 in `docs/backup-schema-audit/BACKUP_TEST_VECTORS.md`.

### Desktop app

1. Open the old desktop app and export a **complete backup** before updating or uninstalling it. The Tauri identifier change means the new app uses a different WebView data directory and will not see old local data automatically.
2. Install the new **Transgender HRT Tracker** app from the canonical releases page when available.
3. Import the complete backup and verify your records before removing the old app's data.

### Docker / self-hosted

- Stop an existing old stack with its actual project (`docker compose -p oyama-hrt down` for the old default), or stop a manual `docker run --name hrt-tracker` container with `docker stop hrt-tracker`; then start the new `transgender-hrt-tracker` stack from the current checkout.
- Keep `./data`: the bind mount is unchanged and is reused by the new stack. `scripts/docker-install.sh` refuses to start while the old `hrt-tracker` container or any other running container mounting this checkout's `./data` exists, prints the matching stop command before port preflight, and never deletes data. `scripts/Dependency-Detection.sh` warns about them.
- Existing Cloudflare deployments keep the Worker name `hrt-tracker`, D1 names/IDs (`hrt-tracker-prod`), and R2 bucket `mahiro-contents`. The rename does not migrate or rename those resources.
- Cloudflare domain/account setup for maintainers is handled externally by @SweetSophia; this repository does not configure it for you. A Workers Paid plan at USD $5/month is sufficient for login/database-query needs when self-hosting. No new official hosted instance is live.

### Calendar

1. Remove or stop old imported events/subscriptions you no longer want.
2. Export the plan again as `transgender-hrt-plan.ics`; new PRODID and UID suffix `@transgender-hrt-tracker` are used.
3. Import the new file into your calendar. The app has no ICS import parser, so it cannot rewrite old events; old reminders keep their old UIDs until replaced.

### Security / signing key

- The old GPG fingerprint `D8673DAE5E8222E597564DC20BAE60175E7820DB` (uid `xunxunProjects`, from the `v1.6.0` asset `oyama-release-key.asc`) is **revoked**. Old documentation named `xunxunProjects-public.asc`, which did not match the published asset.
- New fingerprint: `74E9A1F9139AE1037205C2C97F48C5124D0D5298E1869D676960F8D2ACE56096`.
- No verified public-key download URL, keyserver identity, key filename, signed artifact, or signing claim exists for the new key yet. Verify a future release key's full fingerprint before trusting it:

  ```sh
  gpg --show-keys --with-fingerprint <published-key-file>
  gpg --verify <artifact>.sig <artifact>
  ```

### Tools and funding

- Tools remains at `https://github.com/xunxunProjects/Oyama-s-HRT-Tracker-Tools` (**HRT Tracker Tools**), not renamed.
- The earlier funding vote and its allocation have ended. Donations now go to the current maintainers and no longer belong to the old project team.
- Current donation split: @fantuanmtf 40% (server costs), @SweetSophia 40%, project development and maintenance 20%. Migration `0022_drop_vote_and_donation_addresses.sql` drops the old vote and donation-address tables while keeping `donation_trades`. The single published address is Monero `868Nd59CYJhdBh1E2An4b99BffG99PBxL8tU9PDU3PxWeLAebFgSahD1kqw3t8PafDF48FTN9UF5Sfj3WpYdHkPxEMdShJJ`; other coins are swapped through the Support page in the app. See [`docs/DONATE.md`](https://github.com/fantuanmtf/Transgender-HRT-Tracker/blob/main/docs/DONATE.md).
