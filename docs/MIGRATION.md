# Migrating from Oyama's HRT Tracker

Oyama's HRT Tracker is now **Transgender HRT Tracker**. This guide explains what changed, which data stays compatible, and how to move browser, desktop, Docker, calendar, and security workflows safely.

## What changed and where things live now

- The old hosted instance at `hrt.mahiro.uk` is closed. It provides only a download of all data, including cloud backup, as a single file. There is no announced replacement hosted instance or official domain: mentions of `trans-core.de` are not an active service, and `hrt.mahiro.uk` is not restored.
- The canonical repository is [`fantuanmtf/Transgender-HRT-Tracker`](https://github.com/fantuanmtf/Transgender-HRT-Tracker). Older repository links such as `xunxunProjects/Oyama-s-HRT-Tracker` redirect to the historical upstream `SmirnovaOyama/Oyama-s-HRT-Tracker`; use the canonical repository for current code, releases, and documentation. The project is community-maintained.
- At the time of writing (2026-12-29), the renamed repository has no published release yet. Release and download links point to the canonical [releases page](https://github.com/fantuanmtf/Transgender-HRT-Tracker/releases); check there before downloading desktop builds. Issues are disabled in the renamed repository; use pull requests, or the private security advisory flow for vulnerabilities.
- The independent Tools repository has not been renamed. It remains [`xunxunProjects/Oyama-s-HRT-Tracker-Tools`](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker-Tools) and is now displayed as **HRT Tracker Tools**.

## Identifier map

| Area                                  | Before                                               | After                                                                         | Notes                                                                   |
| ------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Project name                          | Oyama's HRT Tracker                                  | Transgender HRT Tracker                                                       | User-visible name everywhere                                            |
| npm package                           | `oyama-s-hrt-tracker`                                | `transgender-hrt-tracker`                                                     | Cargo package name stays `hrt-tracker`                                  |
| Tauri identifier                      | `com.smirnovayama.hrttracker`                        | `com.fantuanmtf.transgenderhrttracker`                                        | Changes the desktop WebView data directory; see desktop migration below |
| CSS design tokens                     | `src/styles/oyama-tokens.css`                        | `src/styles/transgender-hrt-tokens.css`                                       | Source-file rename only                                                 |
| ICS PRODID / UID suffix               | `-//Oyama Tracker//Plan//EN`, `@oyama-tracker`       | `-//Transgender HRT Tracker//Plan//EN`, `@transgender-hrt-tracker`            | Existing calendar events are not rewritten; re-export                   |
| Exported filenames                    | `oyama-tracker-*`, `oyama-plan.ics`                  | `transgender-hrt-tracker-*`, `transgender-hrt-plan.ics`                       | Includes year-review and picture exports                                |
| Complete backup format                | `oyama-hrt-complete-backup`                          | `transgender-hrt-complete-backup`                                             | New exports use the new format; legacy format remains importable        |
| Docker Compose project / container    | `oyama-hrt` / `hrt-tracker`                          | `transgender-hrt-tracker` / `transgender-hrt-tracker`                         | Volume `./data:/data` stays the same                                    |
| Docker images                         | `hrt-tracker:local`, old GHCR path                   | `transgender-hrt-tracker:local`, `ghcr.io/fantuanmtf/transgender-hrt-tracker` | `docker-publish.yml` derives the GHCR path from the new repository name |
| Cloudflare Worker / D1 / R2 resources | `hrt-tracker`, `hrt-tracker-prod`, `mahiro-contents` | Unchanged                                                                     | Resource names, IDs, and bindings are deliberately preserved            |

## Browser and web-app users

Your local data stays in place. `localStorage` and IndexedDB keys did not change, including the picture-options preference stored under `oyama-picture-options`. Data already in the browser is not deleted or moved by the rename.

- Exporting a complete backup now writes `transgender-hrt-complete-backup`.
- Importing a complete backup still accepts the legacy `oyama-hrt-complete-backup` format, including bundles whose `sourceAccount` tag was computed with the legacy format prefix. Importing an old backup works as before; the next export writes the new format.
- Old backups are not silently rewritten until you export again.

> **Backup format warning:** New exports use `transgender-hrt-complete-backup`.
> Older app versions (up to and including 1.6.0) reject that format, and at the
> time of writing the Tools clients `hrt-cold` and `hrt-tool` accept only the
> legacy `oyama-hrt-complete-backup` format. Before upgrading, keep or export a
> legacy-format complete backup if you rely on either client, and wait for
> Tools to accept the new format before relying on new-format backups there.
> See BTV-20 in `docs/backup-schema-audit/BACKUP_TEST_VECTORS.md`.

## Desktop-app users

The Tauri application identifier changed from `com.smirnovayama.hrttracker` to `com.fantuanmtf.transgenderhrttracker`. Desktop operating systems store WebView data in a directory keyed by that identifier, so the new app will not automatically see the old app's local data.

1. Before updating or removing the old desktop app, open it and export a **complete backup**.
2. Install the new **Transgender HRT Tracker** desktop build.
3. Import the complete backup into the new app. Legacy backups are accepted as described above.
4. Confirm your records are present before removing the old app's data.

Do not assume the old desktop data will appear automatically in the renamed app.

## Docker and self-hosted users

The Docker Compose project, service, container, and local image names changed to `transgender-hrt-tracker`. The data bind mount `./data:/data` and the internal `Dockerfile` database name are unchanged, so existing data can be reused.

If an old stack is still present, `scripts/docker-install.sh` refuses to start and tells you to stop it safely. For the old default Compose project:

```sh
docker compose -p oyama-hrt down
```

If you started it another way, use its actual project or stop the container directly:

- plain `docker compose up` from a differently named directory: find the project label or directory name and run `docker compose -p <project> down`;
- manual `docker run --name hrt-tracker`: run `docker stop hrt-tracker` and remove the old container;
- any other running container that mounts this checkout's `./data`: `scripts/docker-install.sh` detects it, prints the matching stop command, and refuses to start. It also runs this check before port preflight, so a busy old port does not hide the upgrade instruction.

Then start the new stack from the current checkout. Do not delete `./data`; the new stack uses the same bind mount. `scripts/Dependency-Detection.sh` recognizes the new stack and warns about a legacy `hrt-tracker` container or any other running container mounting `./data` without removing it.

For existing Cloudflare deployments, the Worker name `hrt-tracker`, D1 database names/IDs (`hrt-tracker-prod`), and R2 bucket (`mahiro-contents`) are unchanged. The rename does not migrate or rename those deployment resources.

## Calendar users

The ICS export uses the new product identifier and event UID suffix (`@transgender-hrt-tracker`). The app has no ICS import parser, so it cannot rewrite an already imported calendar:

1. Remove or stop any old subscription/imported events you no longer want.
2. Export the plan again as `transgender-hrt-plan.ics`.
3. Import the new file into your calendar.

Old reminders keep their old UIDs until you replace them; new exports will not update those old events automatically.

## Release signing and security key

The old GPG release key fingerprint **`D8673DAE5E8222E597564DC20BAE60175E7820DB`** (uid `xunxunProjects`, from the `v1.6.0` asset `oyama-release-key.asc`) has been **revoked**. Treat signatures made with that key as historical, not as trust for new releases. Older project documentation referred to a key file named `xunxunProjects-public.asc`, which did not match the asset published in the `v1.6.0` release.

The new release key fingerprint is:

`74E9A1F9139AE1037205C2C97F48C5124D0D5298E1869D676960F8D2ACE56096`

No verified public-key download URL, keyserver identity, key filename, signed artifact, or signing claim exists for the new key yet; do not trust an unverified copy merely because it uses the new project name. When a future release publishes its public key and signatures, inspect the fingerprint before verifying:

```sh
gpg --show-keys --with-fingerprint <published-key-file>
# Compare the full fingerprint with the one above before trusting it.
gpg --verify <artifact>.sig <artifact>
```

## Self-hosting and Cloudflare

Domain and Cloudflare setup for the maintainers is handled externally by [@SweetSophia](https://github.com/SweetSophia); this repository does not configure or deploy those accounts for you. For self-hosted Cloudflare deployments, a Workers Paid plan at USD $5/month is sufficient for the login and database-query needs described in the deployment guide. No new official hosted instance is live yet.

## Funding policy

The earlier funding vote and its allocation have ended. Donations now go to the current maintainers and no longer belong to the old project team.

The current split is:

- 40% — [@fantuanmtf](https://github.com/fantuanmtf) (server costs)
- 40% — [@SweetSophia](https://github.com/SweetSophia)
- 20% — project development and maintenance

Migration `0022_drop_vote_and_donation_addresses.sql` drops the old vote and donation-address tables while preserving `donation_trades`. The only published donation address is Monero `868Nd59CYJhdBh1E2An4b99BffG99PBxL8tU9PDU3PxWeLAebFgSahD1kqw3t8PafDF48FTN9UF5Sfj3WpYdHkPxEMdShJJ`; other coins are swapped through the Support page in the app (no account required). See [`docs/DONATE.md`](DONATE.md) for the published channels and `docs/DONATE.zh-CN.md` for the Chinese version.

---

中文版迁移说明见 [`MIGRATION.zh-CN.md`](MIGRATION.zh-CN.md)。
