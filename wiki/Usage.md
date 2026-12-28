# Usage

This page describes the web app. The command-line client is documented in the
[HRT Tracker Tools wiki](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker-Tools/wiki)
(an independent repository that was not renamed).

## First run

Open the app. The first screen asks for the basics the model needs, including
your therapy mode (feminizing or masculinizing). You can change the mode later
under Settings; the app keeps the records you already have.

Records are stored in your browser by default. You do not need an account to
log doses, see the curve, or use the what-if planner. An account is needed for
cloud backup, share links, avatars, and the account-security features below.

## Installation and offline use

The web app is an installable PWA. The install download contains only the app
shell; pages are cached after you open them once, so an installed app works
offline for the pages you have already visited. A page you have never opened
cannot load without a connection. Account, backup, share, and health responses
are never put in the offline cache.

## Navigation

The main navigation has five tabs: **Overview**, **History**, **Labs**,
**Settings**, and **Account**. **Plan**, **Forecast**, and **Share** open from
the Overview. **Account** holds the signed-in user's security and profile pages.
**Admin** appears only for administrators; on a phone it opens from Settings.
While the community funding vote is open, it gets a **Community funding** entry
in the sidebar.

## Doses and history

- **Log a dose** from the overview or from the dose form. Pick the drug, route,
  and dose; the app adds it to the timeline.
- **Injection esters** include estradiol benzoate, valerate, cypionate,
  enanthate, and undecylate (beta), plus testosterone cypionate, enanthate, and
  undecanoate.
- **Sublingual doses** ask how long you held the tablet, from 2 to 15 minutes,
  or let you enter your own time.
- **Gel and patches** are supported for the drugs that use them. Gel entries can
  record the application site, and a pack can be entered in its own units.
- **History** lists recorded doses and lets you correct or remove entries.
  Editing a dose changes the curve immediately.
- **Plan** describes what you take and how often. The overview shows what is
  due today and can log it in one tap.
- **Dose reminders** are on the Plan page. The browser shows a notification at
  the time you set for each medicine, with no medicine name in the notification.
  The times follow the plan and log, so a dose logged early is not announced
  again. The server receives only the reminder times and the browser's push
  address, without your account or records. On iPhone and iPad the app must be
  added to the Home Screen. The calendar file remains available.
- **Forecast** compares continuing the current plan with a planned change,
  including adherence assumptions. It is a simulation; it does not modify your
  records.

Adjunct drugs with a PK model — oral progesterone, spironolactone,
anastrozole, letrozole, exemestane, and depot leuprorelin/triptorelin — draw
their own ng/mL curves alongside estradiol or testosterone. Cyproterone
acetate is modeled too, and bicalutamide remains an opt-in model.
Medroxyprogesterone acetate, raloxifene, and user-named custom medications can
be logged, planned, stocked and shared, but they have no level model and draw
no curve.

## Labs and calibration

- Record a blood test with its date, value, unit, and assay. The app converts
  between the units it supports and shows the result next to the estimate.
- Estradiol can be calibrated against your labs with EKF, OU-Kalman,
  Hybrid-MIPD, Full Bayes, or Personal PK. Personal PK samples per-route level,
  clearance, and absorption with MCMC. The other methods fit the level and, for
  EKF, MIPD, and Full Bayes, clearance as well; OU-Kalman adjusts the amplitude
  only. You can also edit the model parameters by hand under Settings.
  Calibration is optional; the uncalibrated curve remains available.
- The hormone level timeline draws a band around the estimated curve showing
  how far the estimate typically falls from your own blood tests. It appears
  only once enough results are logged for the calibration to measure that error;
  the curve's name shows the figure. The target range keeps two dashed lines and
  a label without a filled tint.
- You can set a custom **target range** under Settings, General: enter a minimum
  and maximum for estradiol or testosterone in either unit, start from the app
  default or the Australian guidance, or switch it off. The Overview, its chart,
  and the forecast follow it on this device. A page shared with someone else
  still shows the default range.
- Lab results are personal data. They are not included in share links, and
  backups are encrypted before they leave the browser.

## Weight

Weight records are used by the model where its parameters depend on body size.
Add or update a weight entry under the weight settings. Age is optional and,
where the model supports it, feeds the same size- and age-dependent parameters.
Weight is not included in share links.

## Supplies

Supplies track how much of each medicine you have. Logged doses are subtracted
automatically, and the overview warns you before a supply runs out. Adjust the
count when you refill or correct a mistake.

## Backup, export, and import

- **Cloud backup** uploads an end-to-end encrypted copy. The server stores
  ciphertext; the key is derived from your account password in the browser and
  cached on this device. Losing the password means the backup cannot be read. A
  passwordless passkey sign-in does not derive the cloud key on that device; the
  Account sync row shows it as locked and offers **Unlock**, which asks for your
  account password. Signing out clears the cached cloud key from the device.
- **Export** writes a regular JSON file (optionally encrypted), CSV, or PDF.
  The PDF report opens with a summary of current medicines and the latest lab
  results, groups doses by month with year and time, writes medicines and routes
  in full, and shows a patch's release rate rather than `0 mg`.
  **Complete backup** writes both therapy modes' records, calibration and model
  settings, plan items, quick doses, supplies, weight, drug parameters, and
  display preferences into one JSON file. Complete backups are not encrypted,
  and the app warns before downloading one.
- **Import** handles a regular backup by replacing records in the modes the
  file covers after a warning; it is not a merge, and with cloud sync on the
  change reaches your other devices. Export a copy first if you want to keep
  what is here. A **complete backup** merges by default: a preview lists what
  will be added, updated, skipped, and any deletions recorded in the backup; it
  does not clear unrelated local records. Overwriting calibration asks for a
  separate confirmation.
- **Replace this device from a complete backup** is a separate destructive
  action on the Import page. It accepts only a complete backup that carries both
  modes, their records and deletions, and calibration. It asks for confirmation
  before replacing local records and settings, keeps a crash-recovery journal
  that restores the previous data if a write fails, and reloads to finish
  recovery after a partial write. With cloud sync on, the replaced state reaches
  your other devices.
- Export files and backups contain health data. Treat them like any other
  medical record.

The exact backup envelope and share formats are documented in the repository
under `docs/` and in the Tools wiki's protocol pages.

## Share links

A share link exposes a read-only view of dose history and the curve. The
decryption key lives only in the link fragment, so anyone with the complete
link can read it. Lab results, weight, and account details are never included.
A link can expire up to the end of 2100. Expiries more than 365 days away are
outside the window where the sharing design's security is guaranteed; the link
key stays valid until expiry, so anyone with the complete link can read the
snapshot until then. Revoke a link when you no longer need it; revoking removes
the stored payload.

## F2F keyrings

The **F2F** page handles cohort keyrings. Cohort membership and escrow are
operator features; the protocol, keyring format, and operator commands are
documented in the [HRT Tracker Tools wiki](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker-Tools/wiki/F2F-Keyrings)
and in `docs/hrt-protocol/F2F_SERVICE.md`.

## Account and security

An account adds:

- **Profile and avatar** editing.
- **Password change** and **two-factor authentication**, including recovery
  codes. Once a second factor exists, changing the password, MFA, passkeys, or
  recovery codes also requires confirmation with a passkey, the current code, or
  a backup code; a stolen session and password are not enough. On an account
  with a passkey, security changes (changing the password, adding or removing a
  passkey, new backup codes, enabling an authenticator, deleting the account,
  or approving a new device) can be confirmed with the passkey itself; backup
  codes still work there too.
- **Sessions**: review and revoke signed-in devices.
- **Passkey sign-in**, where the deployment supports it. Passkeys require a
  secure context (https or localhost).
- **HRT device security**: revoke paired `hrt://` devices. Revoking a device
  also deletes its paired session.
- **Account deletion**, which removes the account and its server-side data.
  Deletion also requires the current second factor when one is configured.
- **Sign out** asks first, showing how many of this account's records are on the
  device and whether they are backed up. **Keep on this device** files them
  under the account so they come back on the next sign-in; **Remove from this
  device** deletes those local records, and if they are not backed up they
  cannot be brought back. Encrypted cloud backups stay in the account either
  way.
- **Storage diagnostics** (under Account) opens a read-only page showing the
  signed-out records on this device, this account's local health data, and
  counts for any other accounts found in the browser. **Download recovery
  snapshot** saves the raw values of health keys for the signed-out namespace
  and the current account only; it never uploads, merges, or deletes anything,
  and the file is unencrypted. Corrupt stored JSON values are preserved in a
  recovery snapshot instead of being overwritten with an empty default, and are
  included in that download.
- **Import records saved while signed out** appears on Account when the
  signed-out namespace has records. It merges them into the signed-in account
  and leaves the signed-out copy on the device.

Sign-in tokens are bound to the deployment's `JWT_SECRET`. Changing that secret
signs every session out; the app has no previous-secret fallback.

## Settings

Settings cover the therapy mode, age, weight, calibration, target range,
appearance, language, export/import, sharing, reminders, year in review, and the
optional hrt:// pairing controls. Language changes apply immediately and are
stored with your local settings. Nine languages are available: 简体中文,
正體中文, 廣東話, English, 日本語, 한국어, Türkçe, Русский, and Українська.

Appearance settings include the theme and the prediction-curve preference. The
app respects the system preference where the browser exposes it. General holds
the therapy mode, weight, age controls, target range, and the community-funding
entry. Data settings hold backup, export/import, local-data controls, and
**Year in Review**; in December and January it also opens from the Overview.
The review shows an animated pixel winter landscape grown from your records,
with totals, estimated levels, doses, and lab results, and saves as an image
made on the device with medicine names and lab results hidden unless you turn
them on. About holds the model explanation, HRT guide, credits, disclaimer,
OpSec notes, update log, and intro, plus developer-mode tools such as the
simulator. The Transparency page has been removed; `/api/transparency` remains a
public statistics endpoint and health check.

**Save as image** on the Overview opens a preview where you choose the range
and what the image shows (current levels, target range, lab results, doses, or
forecast) before saving. The save page notes that such images can have their
reach restricted or be removed on Douyin.

## Administrators

An administrator sees an **Admin** page in addition to the normal navigation.
It has four areas: **Users** (accounts, sign-in, cloud backups, two-factor
reset, and memorial accounts), **Notice** (the site banner), **Donation**
(direct Monero and Trocador payout), and **System** (storage and server status).
Destructive writes ask for the admin password again and use a short-lived
step-up token; a missing or expired token returns `ADMIN_REAUTH_REQUIRED`.
Administrator access is authorized by the Worker; hiding the page in the
frontend is not the security boundary.

Set the built-in administrator with `ADMIN_USERNAME` and `ADMIN_PASSWORD` (set
both or neither), or use the deployment's account controls. See
[Deployment](Deployment) and [Security](Security).

## Command line

`hrt-tool` reads the same data model from the command line: `status`, `look`,
`add dose`, `lab`, `weight`, `export`, and the interactive console. It talks to
a server over `https://` or `hrt://` and keeps its own encrypted vault. Start
with the [HRT Tracker Tools wiki Quick Start](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker-Tools/wiki/Quick-Start).

## Troubleshooting

- **The curve looks wrong after an edit.** Check the dose's time zone and the
  route; the model uses the recorded local time.
- **A lab is far from the estimate.** That is common. Use the lab calibration
  tools if you want the model to fit your results, and discuss the numbers with
  a clinician.
- **Cloud backup or sign-in fails.** Check that the Worker is reachable, that
  `JWT_SECRET` is valid, and that the browser is not blocking storage. The
  Docker health check is `/api/transparency`.
- **Passkeys or installation are unavailable.** Serve the app over https (or
  open it on localhost). Plain http on a LAN works for the app itself but not
  for those browser features.
- **A page is blank offline.** Only pages opened before going offline are
  cached. Reconnect once to fetch the chunk.
- **A credential change asks for confirmation.** On an account with a passkey
  the page may ask you to confirm with the passkey; the current TOTP code or a
  backup code also works where offered. This is the step-up check, not an error.
- **Admin actions return `ADMIN_REAUTH_REQUIRED`.** Re-enter the admin password
  when prompted; the step-up token expires after five minutes.
- **A self-hosted instance answers 503 on every route.** The Worker rejected
  `JWT_SECRET`. See [Deployment-Docker](Deployment-Docker) for the rules.
