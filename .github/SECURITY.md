# Security Policy 安全政策

This app stores health information, so we take security reports seriously and
are grateful for them.

本应用涉及健康信息，因此我们非常重视安全问题，也非常感谢每一份报告。

---

## Reporting a vulnerability 报告漏洞

**Please do not open a public issue, discussion or pull request for a security
problem.** Report it privately instead:

**请不要通过公开的 issue、讨论或 PR 报告安全问题**，请私下报告：

1. Go to the repository's **Security** tab and choose **Report a vulnerability**,
   or open <https://github.com/fantuanmtf/Transgender-HRT-Tracker/security/advisories/new>
   directly.

   打开仓库的 **Security** 标签页并选择 **Report a vulnerability**，或直接访问
   <https://github.com/fantuanmtf/Transgender-HRT-Tracker/security/advisories/new>。

2. Describe the problem, how to reproduce it, which version or deployment it
   affects, and what an attacker could do with it. A proof of concept helps, but
   please use test accounts and never access data that is not yours.

   描述问题、复现步骤、受影响的版本或部署，以及攻击者可能借此造成的影响。附上概念验证会很有帮助，
   但请使用测试账号，切勿访问不属于您的数据。

Only the maintainers can see the report. You can write in English or Chinese.

报告仅维护者可见，中英文皆可。

### What to expect 处理流程

- We aim to acknowledge a report within **7 days** and to share our assessment
  and a plan soon after.

  我们会尽量在 **7 天内**确认收到报告，并随后告知评估结果与处理计划。

- We fix confirmed problems in a new release and publish a GitHub security
  advisory once users can update. We are happy to credit you there unless you
  prefer to stay anonymous.

  确认的问题会在新版本中修复，并在用户可以更新后发布 GitHub 安全公告。除非您希望匿名，
  我们很乐意在公告中致谢。

- Please give us a reasonable chance to fix the problem before disclosing it
  publicly.

  在公开披露之前，请给我们合理的修复时间。

## Supported versions 支持的版本

Security fixes go into the latest release. Please update to the latest release
before reporting, and tell us if an older version you rely on is affected.

安全修复会进入最新版本。报告前请先更新到最新版本；如果您依赖的旧版本受影响，也请告诉我们。

| Version 版本            | Supported 支持 |
| ----------------------- | -------------- |
| Latest release 最新版本 | Yes 是         |
| Older releases 旧版本   | No 否          |

## Scope 范围

In scope: the web app, the Cloudflare Worker API (`src/server/worker.ts`), the Docker
image and the desktop app in this repository. Problems in a third-party
deployment should go to whoever runs it, though we would like to hear about
anything that comes from our code.

范围包括本仓库中的网页应用、Cloudflare Worker API（`src/server/worker.ts`）、Docker 镜像与桌面应用。
第三方部署的问题请联系其运营者；但如果问题源于我们的代码，也欢迎告诉我们。

Questions about the accuracy of a concentration estimate are not security
issues; issues are currently disabled on this repository, so please share them
in a pull request or through the repository instead.

关于浓度估算准确性的问题不属于安全问题。本仓库目前关闭了 issue，请通过 PR 或仓库主页与我们分享。

## Post-quantum status 后量子状态

Health payloads are encrypted with AES-256-GCM, which is symmetric and not
broken by Shor's algorithm. The rc9/rc10 hrt/1 transition adds an optional
ML-DSA-65 signature alongside the existing P-256 device certificate. This is
hybrid authentication, not a claim that passkeys, OpenPGP, TLS certificate
chains, Tor or I2P are post-quantum. See
[`docs/hrt-protocol/PQ_MIGRATION.md`](../docs/hrt-protocol/PQ_MIGRATION.md) for
the exact protocol and the non-claims.

健康数据使用 AES-256-GCM 加密，属于对称加密，不会被 Shor 算法攻破。rc9/rc10 的
hrt/1 迁移会在现有 P-256 设备证书之外增加可选的 ML-DSA-65 签名。这是混合认证，
不代表通行密钥、OpenPGP、TLS 证书链、Tor 或 I2P 已经后量子化。准确协议与不作
承诺的范围见 [`docs/hrt-protocol/PQ_MIGRATION.md`](../docs/hrt-protocol/PQ_MIGRATION.md)。

## Release signing 发布签名

The old project release signing key is **revoked**. Its fingerprint was
`D8673DAE5E8222E597564DC20BAE60175E7820DB` (uid `xunxunProjects`), and it was
distributed in the v1.6.0 release as `oyama-release-key.asc` (older
documentation referred to `xunxunProjects-public.asc`, which did not match the
published asset). Do not trust signatures or downloads verified with that old
key.

旧的项目发布签名密钥已**吊销**。其指纹为
`D8673DAE5E8222E597564DC20BAE60175E7820DB`（uid `xunxunProjects`），曾以
`oyama-release-key.asc` 随 v1.6.0 版本发布（旧文档提到的
`xunxunProjects-public.asc` 与实际发布文件名不一致）。请勿信任使用该旧密钥验证的
签名或下载。

The expected fingerprint for future release signing keys is:

未来发布签名密钥的预期指纹为：

`74E9A1F9139AE1037205C2C97F48C5124D0D5298E1869D676960F8D2ACE56096`

At the time of writing, no new public key download location, keyserver
identity or signed release artifact has been published and verified in this
repository. When a future release provides a public key, check its full
fingerprint before importing it:

截至本文撰写时，本仓库尚未发布并验证新的公钥下载地址、密钥服务器身份或已签名的
发布产物。未来版本提供公钥时，请先核对完整指纹再导入：

```bash
gpg --show-keys --with-fingerprint <keyfile>
```

Only import the key if every fingerprint character matches the expected
fingerprint above. Then verify the detached signature and checksum before
running a downloaded binary; report any mismatch privately through the
security advisory link above. Do not trust a key file merely because it
carries the project name.

仅当指纹的每一位都与上方预期指纹一致时才导入该密钥。随后请验证分离签名与校验和，
确认无误后再运行下载的二进制文件；如有不一致，请通过上方安全公告链接私下报告。
不要仅因密钥文件带有项目名称就信任它。

GPG signatures verify file integrity and the signer's identity. They are not a
substitute for Apple notarization or Windows Authenticode.

GPG 签名用于验证文件完整性与签名者身份，不等同于 Apple 公证或 Windows
Authenticode。

---

## Self-hosting securely 安全地自托管

If you run your own copy:

如果您自行部署：

- Set `JWT_SECRET` to a random value of at least 32 characters, for example
  `openssl rand -base64 48`. The Worker refuses to start with a missing, short
  or weak secret. Never commit it.

  将 `JWT_SECRET` 设置为至少 32 个字符的随机值，例如 `openssl rand -base64 48`。
  缺少、过短或过弱的密钥会导致 Worker 拒绝启动。切勿将其提交到代码库。

- The hrt-tool pairing page stays hidden unless `HRT_RAW_ENABLED=1` and
  `HRT_SERVICE_TOKEN` (at least 16 characters) are both set. Keep the token in
  a secret, not in the repository.

  hrt-tool 配对页面默认隐藏，只有同时设置 `HRT_RAW_ENABLED=1` 与
  `HRT_SERVICE_TOKEN`（至少 16 个字符）才会显示。请将令牌保存为 Secret，不要提交到仓库。

- The Worker sends a strict CSP with `script-src 'self'`. Cloudflare features
  that inject scripts into the page (Web Analytics and the JS
  detection/challenge bootstrap) are blocked by it. Either disable those
  features for the zone or supply a nonce/hash through your CSP setup; do not
  weaken the policy with `'unsafe-inline'`.

  Worker 会发送 `script-src 'self'` 的严格 CSP。Cloudflare 注入页面的脚本
  （Web Analytics 与 JS 检测/质询引导脚本）会被拦截。请为站点关闭这些功能，
  或在 CSP 配置中提供 nonce/hash；不要用 `'unsafe-inline'` 削弱策略。

- `ADMIN_USERNAME` and `ADMIN_PASSWORD` are optional. If you use them, set both
  to strong, unique values and store them as secrets
  (`wrangler secret put`, or the `.env` file for Docker).

  `ADMIN_USERNAME` 与 `ADMIN_PASSWORD` 是可选项。如需使用，请同时设置为强且唯一的值，
  并以 Secret 方式保存（`wrangler secret put`，或 Docker 的 `.env` 文件）。

- Serve the app over HTTPS only.

  仅通过 HTTPS 提供服务。

- Keep up with releases; Dependabot and CodeQL watch this repository, and fixes
  ship in new versions.

  及时跟进新版本；本仓库由 Dependabot 与 CodeQL 持续检查，修复会随新版本发布。

The history of past security changes is in [CHANGELOG.md](../docs/CHANGELOG.md).

以往的安全改进记录见 [CHANGELOG.md](../docs/CHANGELOG.md)。
