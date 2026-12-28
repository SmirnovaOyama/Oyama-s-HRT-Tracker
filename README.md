<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/images/hero-dark.png" />
    <img src="./docs/images/hero-light.png" alt="Oyama's HRT Tracker on a phone: the current estimated estradiol level, today's dose and the hormone level timeline, next to a month of estradiol levels" />
  </picture>
</p>

<p align="center">
  <b>English</b>
  &nbsp;&nbsp;&nbsp;
  <a href="./docs/README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  Log your HRT doses and see the hormone levels they produce. Private, open source and free of charge.
</p>

<p align="center">
  <a href="https://hrt.mahiro.uk"><b>Download your data</b></a>
  &nbsp;&nbsp;&nbsp;
  <a href="https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/releases/latest"><b>macOS and Windows</b></a>
  &nbsp;&nbsp;&nbsp;
  <a href="#support-the-project"><b>Support the project</b></a>
</p>

> [!IMPORTANT]
> The hosted site, [hrt.mahiro.uk](https://hrt.mahiro.uk), is no longer available and only offers a download of your data.

# Table of Contents

- [Introduction](#introduction)
- [Support the project](#support-the-project)
- [Features](#features)
  - [Why it is different](#why-it-is-different)
  - [Hormone levels](#hormone-levels)
  - [Doses and plans](#doses-and-plans)
  - [Lab results](#lab-results)
  - [Supplies](#supplies)
  - [Backup and sharing](#backup-and-sharing)
  - [Where the model comes from](#where-the-model-comes-from)
- [Command-line tools](#command-line-tools)
- [Contributing](#contributing)
- [For AI contributors](#for-ai-contributors)
- [Maintainers](#maintainers)
- [Legal](#legal)

# Introduction

**Oyama's HRT Tracker** is a privacy-focused tool for logging hormone replacement therapy and simulating the hormone levels your doses produce. It has a feminizing mode (estradiol, plus cyproterone acetate and other adjuncts) and a masculinizing mode (testosterone, plus blockers and aromatase inhibitors), and it can log user-named custom medications too.

**Runs in the browser, as an installable app, and on macOS and Windows.**

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/images/gallery-dark.png" />
    <img src="./docs/images/gallery-light.png" alt="Six screens of the app: overview, hormone level timeline, what-if, dose history, lab results and logging a dose" />
  </picture>
</p>

From left to right: the overview with the current estimate, a month of estradiol levels, the what-if planner, the dose history, lab results next to the model, and logging a new dose. The screenshots use sample records; to make them again, see [design/readme](./design/readme/README.md).

> [!WARNING]
> **Not medical advice.** This app shows estimates from a pharmacokinetic model. They can differ substantially from your real hormone levels and are no substitute for blood tests or a clinician. Do not start, stop or change any medication based on this app alone.

# Support the project

The tracker is free and will remain free: there are no subscriptions, paid features or advertisements, and donations never unlock or add anything. If you find it useful and wish to support it, you may make a donation. Donations are **optional and never required**.

Why donations are needed: the public instance, the domain, and the AI calls used during development all incur real costs. If funding remains insufficient for an extended period, development will slow down.

- Monero: `86fnX9pg9VqD5SjJNDjbxKemf5wEvHz7mDojKztJyov8PVKCGVeC7QKijLQrb9QT7KabaXhXFn3HoPbDvWAk6dYrUBgB9p5`
- Bitcoin: `bc1qdgfj0rm0tguna4nk36lxmeq45h59hscusrthk2`

See [DONATE.md](./docs/DONATE.md) for how donations are split (40% project, 30% @fantuanmtf, 30% @SmirnovaOyama).

# Features

## Why it is different

- **Private by default**: your records stay in your browser unless you turn on cloud backup or make a share link, and both are end-to-end encrypted.
- **Open source**: every line is public under the MIT License, so anyone can check how the estimates are made.
- **Free**: no subscriptions, no paid features, no ads. Donations are optional and never unlock anything; see [DONATE.md](./docs/DONATE.md).
- **Available in nine languages**: Simplified Chinese, Traditional Chinese, Cantonese, English, Japanese, Korean, Turkish, Russian and Ukrainian.

## Hormone levels

- See the estimated level over time: estradiol in pg/mL, cyproterone acetate and other modeled adjuncts in ng/mL, and total testosterone in ng/dL
- Estradiol by injection (benzoate, valerate, cypionate, enanthate, and undecylate in beta), oral, sublingual, gel and patch
- Testosterone by injection (cypionate, enanthate, undecanoate) and gel
- Modeled adjuncts: oral progesterone, spironolactone, anastrozole, letrozole, exemestane, and depot leuprorelin/triptorelin; bicalutamide remains an opt-in model
- Log medroxyprogesterone acetate, raloxifene and custom medications (with your own name); they have no level model, so they draw no curve
- For sublingual doses, select how long the tablet is held (2 to 15 minutes) or enter a custom time
- Once enough lab results are logged, the timeline draws a typical-error band around the estimate

## Doses and plans

- Record what you take and how often; the overview shows what is due today and logs it with one tap
- Set your own target range in Settings, General, or turn it off; the overview, chart and forecast follow it on this device
- Turn on dose reminders on the Plan page: the browser notifies you at your chosen times, and the calendar file remains available
- Compare continuing the current regimen with a planned change in the what-if view
- Look back on a year: an animated pixel winter landscape grown from your doses and estimated levels, with its totals, estimated levels and lab results, to save as an image made on the device
- Save the overview or year in review as an image, choosing what it shows in a live preview before saving

## Lab results

- Log blood test results and see them on the curve next to the estimate
- Calibrate the estradiol model to you with EKF, OU-Kalman, MIPD, Full Bayes or Personal PK (a level per route, clearance and absorption speed, sampled with MCMC), or edit its parameters by hand
- Export a report as a PDF laid out in the app's design, with a current-medicines and latest-labs summary and doses grouped by month

## Supplies

- Track the remaining quantity of each medicine
- Logged doses are subtracted automatically, and the overview warns you before you run out

## Backup and sharing

- Back up to the cloud with end-to-end encryption, or export a file
- Share a read-only link to your dose history and curve; the key lives only in the link, and lab results, weight and account details are never included
- Read the [privacy notice](./docs/PRIVACY.md) for full details

## Where the model comes from

The estradiol pharmacokinetic model is based on `PKcore.swift` and `PKparameter.swift` by **@LaoZhong-Mihari**, from the **[HRT-Recorder-PKcomponent-Test](https://github.com/LaoZhong-Mihari/HRT-Recorder-PKcomponent-Test)** repository. Its three-compartment structure, two-part injection depot kinetics and sublingual absorption tiers come from there.

This project has since adjusted and extended the model: it adds testosterone (injection esters, gel and patch) for the masculinizing mode, cyproterone acetate on its own curve, and estradiol undecylate injections; it revises the gel and sublingual handling; and it can calibrate the estradiol curve against your lab results. See [Algorithm Explanation.md](./docs/Algorithm%20Explanation.md) for the details.

# Command-line tools

The offline tools live in the separate **[Oyama-s-HRT-Tracker-Tools](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker-Tools)** repository. [`hrt-tool`](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker-Tools/blob/main/tools/hrt-tool/README.md) is a pre-release command-line client for the same data:

- `status` shows the current estimate, the projected curve and recent blood tests;
- `add dose` records a dose interactively;
- `proxy socks5://…` connects through Tor or I2P, with DNS resolved by the proxy;
- the vault, sessions and named connections are encrypted at rest.

The CLI is experimental; the website does not depend on it and never handles OpenPGP keys or passphrases. Build and release downloads are in the [Tools repository](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker-Tools).

# Contributing

Contributions are welcome, and you do not need to be a programmer to help. See [CONTRIBUTING.md](./.github/CONTRIBUTING.md) for running the app locally, a map of the code, adding a translation and making a release, and please follow the [Code of Conduct](./.github/CODE_OF_CONDUCT.md). To report a security problem, see [SECURITY.md](./.github/SECURITY.md).

# For AI contributors

If you are an AI agent working in this repository, read [docs/AI-GUIDE.md](./docs/AI-GUIDE.md) before changing code. It maps the repository structure and modules, the data and trust boundaries, the checks CI runs, and the rules for changing the model, database, API, and deployment scripts.

The guide is in English so different agents and tools can share one canonical reference. This README and [CONTRIBUTING.md](./.github/CONTRIBUTING.md) stay bilingual for people.

# Maintainers

<p align="center">
  <b>Maintainers</b>
  <br />
  everyone on this planet
  <br />
  <br />
  <img src="./src/assets/everyone.webp" alt="An anime girl with twin tails smiling and holding out her hand" width="480" />
  <br />
  The one cannot be defeated
  <br />
  <br />
  <b>Original model</b>
  <br />
  <a href="https://github.com/LaoZhong-Mihari">@LaoZhong-Mihari</a>
  <br />
  <br />
  <b><a href="https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/graphs/contributors">Contributors</a></b>
  <br />
  <br />
  <a href="https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/graphs/contributors">
    <img src="https://contrib.rocks/image?repo=xunxunProjects/Oyama-s-HRT-Tracker" alt="Contributors" />
  </a>
</p>

To report a bug or suggest an improvement, [open an issue](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/issues/new/choose).

Wishing steady progress and good health to everyone who uses this tool.

# Legal

**Oyama's HRT Tracker is for information only and is not medical advice. Its estimates come from a model and can differ substantially from your real levels. Use it at your own risk, and consult a clinician about any change to your treatment.**

This project is released under the MIT License; see [LICENSE](./LICENSE). How your data is handled is described in the [privacy notice](./docs/PRIVACY.md).

If you use this code publicly, keep the credit for the original algorithm: link visibly to [HRT-Recorder-PKcomponent-Test](https://github.com/LaoZhong-Mihari/HRT-Recorder-PKcomponent-Test) and follow the license terms of that code.
