# Changelog 更新日志

Notable changes to this project. Full release notes for each version are on the
[GitHub releases page](https://github.com/fantuanmtf/Transgender-HRT-Tracker/releases).

本文件记录项目的重要变更。每个版本的完整更新说明见
[GitHub Releases](https://github.com/fantuanmtf/Transgender-HRT-Tracker/releases)。

---

## Unreleased after 1.6.0 (main, as of 2026-12-28)

- The hosted site is no longer available (`src/shared/siteClosed.ts`): one page
  for downloading all data remains, and an API that answers only sign-in and backup
  reads. Self-hosted copies and the desktop app are not affected.
  托管站点已停止服务（`src/shared/siteClosed.ts`）：仅保留下载全部数据的页面，
  API 仅响应登录与读取备份。自托管实例与桌面应用不受影响。
- The page of the closed site and the READMEs ask everyone to fork the repository
  and deploy it to their own Cloudflare account.
  停用页面与 README 鼓励每一个人 fork 本仓库，并部署到自己的 Cloudflare 账户。
- The maintainer on the Credits page and in the READMEs is now "everyone on this
  planet", with a picture there.
  致谢页面与 README 中的维护者改为 “everyone on this planet”，并在该处加入图片。
- Features: custom target range in Settings → General (applied on this device
  to the Overview, chart, and forecast; shared pages keep the default range);
  dose reminders on the Plan page (anonymous push subscription and times,
  payload-free notifications, calendar file unchanged); Year in Review with a
  saved image that hides medicine names and lab results by default; live
  preview for Save as image; a typical-error band around the lab-calibrated
  curve; a redesigned PDF report; formal wording across languages.
  功能：设置 → 常规中的自定义目标范围（在本设备的概览、图表与预测中生效，
  分享页仍使用默认范围）；用药方案页的用药提醒（匿名推送订阅与时间、无内容
  通知，日历文件保留）；年度回顾与默认隐藏药名和化验的保存图片；“保存为图片”
  实时预览；化验校准曲线周围的典型误差带；新版 PDF 报告；各语言改用正式语体。
- Fixes: sync tombstones no longer hide newer records; complete-backup merges
  keep newer calibration settings, preserve plan timestamps, and require a
  fresh preview; sublingual plan edits keep custom absorption; forward
  calibration and fitted clearance behave correctly in Overview forecasts;
  `runSimulation` no longer enables models for `false` or `null` options;
  dosing-route fixes and merged curve readers; dynamic SHBG follows swallowed
  E2 and SC is treated as a depot route; mobile scroll bounce and iPhone back
  swipe fixes.
  修复：同步墓碑不再遮蔽较新的记录；完整备份合并保留较新的校准设置与原计划
  时间戳，并要求重新预览；编辑舌下计划保留自定义吸收比例；前向校准与拟合清除率
  在概览预测中正确生效；`runSimulation` 不再因 `false`/`null` 选项启用模型；
  两处给药途径修复与曲线读取器合并；动态 SHBG 使用吞服 E2，SC 视为库房途径；
  手机滚动回弹与 iPhone 返回滑动修复。
- Security: passkey confirmation for sensitive account changes (password,
  passkeys, backup codes, authenticator, account deletion, new-device
  approval); passkey flow hardening and vulnerable dependency updates; remaining
  security review gaps closed; dose reminders store no account link or health
  data in `reminder_devices` (migration `0021_reminders.sql`).
  安全：通行密钥可确认敏感账户变更（密码、通行密钥、备用码、验证器、删除账户、
  批准新设备）；加固通行密钥流程并更新有漏洞的依赖；关闭剩余安全审查缺口；
  用药提醒在 `reminder_devices` 中不保存账户关联或健康数据（迁移 `0021_reminders.sql`）。
- Tooling and docs: deterministic 200k-run PK stress suite and PubMed
  literature validation baseline; repository root tidy-up (#387, #388); no AI
  co-author or generated-by lines in commits and PRs; Transparency page
  removed while `/api/transparency` remains a public statistics endpoint.
  工具与文档：确定性的 20 万次 PK 压力测试套件与 PubMed 文献验证基线；仓库根目录
  整理（#387、#388）；提交与 PR 不添加 AI 共作者或生成标识；透明度页面下线，
  `/api/transparency` 仍作为公开统计接口保留。
- The ended community funding vote is replaced by a permanent, no-login Support
  page under Settings (`settings-support`). Donations use the single canonical
  Monero address `868Nd59CYJhdBh1E2An4b99BffG99PBxL8tU9PDU3PxWeLAebFgSahD1kqw3t8PafDF48FTN9UF5Sfj3WpYdHkPxEMdShJJ`,
  with Trocador invoices for other coins and the current 40/40/20 split
  (@fantuanmtf for server costs, @SweetSophia, project development and
  maintenance); the old vote and its allocation have ended and donations no
  longer belong to the old project team.
  已结束的社区资助投票已替换为设置中的永久、无需登录支持页面（`settings-support`）。
  捐赠使用唯一规范 Monero 地址 `868Nd59CYJhdBh1E2An4b99BffG99PBxL8tU9PDU3PxWeLAebFgSahD1kqw3t8PafDF48FTN9UF5Sfj3WpYdHkPxEMdShJJ`，
  其他币种通过 Trocador 生成兑换账单，当前分配为 40/40/20（@fantuanmtf 用于服务器费用、
  @SweetSophia、项目开发与维护）；旧投票及其分配方案已结束，捐赠不再属于旧项目团队。
- Removed the funding vote UI, APIs, shared rules, admin donation address
  configuration, and old public donation addresses. Migration
  `0022_drop_vote_and_donation_addresses.sql` drops `community_vote_ballots`
  and `donation_addresses` while preserving `donation_trades`.
  移除资助投票界面、API、共享规则、管理员捐赠地址配置和旧的公开捐赠地址。迁移
  `0022_drop_vote_and_donation_addresses.sql` 删除 `community_vote_ballots` 与
  `donation_addresses`，保留 `donation_trades`。

---

## 1.6.0 — final release (2026-12-07)

- Merges `main` into the rc line: update log under Settings → About, one-tap
  list picker, forecast chip, saved Overview picture, Tauri 2.x, and the
  minimatch override. Version fields move to `1.6.0`.
  将 `main` 合入 rc 线：设置 → 关于的更新记录、单击列表选择器、预测标签、
  概览截图、Tauri 2.x 与 minimatch override。版本号更新为 `1.6.0`。
- Security: passkey sign-in now requires user verification; TOTP enrolment
  needs the existing second factor; HRT pairing and passkey-option lookups are
  rate-limited; the Admin-name timing leak is closed; account deletion removes
  paired devices, trusted addresses and lockout rows.
  安全：通行密钥登录要求设备验证；启用 TOTP 需要现有第二因素；HRT 配对与
  通行密钥选项查询加入限流；修复管理员名称时序泄露；删除账号会清理已配对
  设备、受信地址与锁定记录。
- Data: deleting a quick dose or supply no longer resurrects it on the next
  save or cloud merge.
  数据：删除快捷剂量或库存后，不再在下次保存或云合并时复活。
- Encryption compatibility: a cleartext cloud upload from an older client is
  accepted with `warning: PLAINTEXT_BACKUP` and encrypted on the next save;
  `ENFORCE_ENCRYPTED_BACKUPS=1` restores the strict reject. No envelope or
  device-auth format change.
  加密兼容：旧客户端的明文云备份会被接受并返回 `PLAINTEXT_BACKUP` 警告，
  下次保存时改为加密；`ENFORCE_ENCRYPTED_BACKUPS=1` 可恢复严格拒绝。信封与
  设备认证格式不变。
- Docker: the runtime image installs `ca-certificates`; without it workerd
  aborted at startup with "No CA certificates were loaded from the system",
  so the container could not serve a clean host.
  Docker：运行时镜像安装 `ca-certificates`；缺少时 workerd 启动即报
  “No CA certificates were loaded from the system”，容器无法在干净主机上启动。

---

## 1.6.0-rc.9 — post-quantum transition (unreleased, `feat/1.6-pq`)

- Adds a versioned encryption envelope (`v: 2`, suite/KDF metadata) for cloud
  backups and export files while keeping the outer `cloud: 1` discriminator
  readable by old clients. New web cloud uploads must be encrypted; legacy
  plaintext rows remain readable and are not bulk-deleted. Unknown future
  suites fail closed instead of being mistaken for plaintext.
  为云备份与导出文件加入版本化加密信封（`v: 2`、套件/KDF 元数据），同时保留
  旧客户端可识别的外层 `cloud: 1`。网页端新的云备份上传必须是密文；历史明文行
  仍可读取且不会批量删除。未知的未来套件会失败关闭，而不会被当成明文。
- Adds optional hybrid `hrt/1` device authentication: the existing P-256
  certificate remains the identity, and an ML-DSA-65 key signs the same
  canonical request. `hrt.pq` advertises support; a hybrid device cannot
  silently downgrade to P-256, and existing P-256 devices keep working.
  为 `hrt/1` 设备认证加入可选的混合模式：现有 P-256 证书仍是身份，ML-DSA-65
  密钥对同一规范化请求签名。`hrt.pq` 用于声明支持；混合设备不能静默降级到
  P-256，现有 P-256 设备继续工作。
- Adds `migrations/0020_hrt_device_pq.sql` and the protocol contract in
  `docs/hrt-protocol/PQ_MIGRATION.md`. The external `hrt-tool` client lives in
  the separate Tools repository and must opt in after checking `hrt.pq`.
  新增 `migrations/0020_hrt_device_pq.sql`，协议契约见
  `docs/hrt-protocol/PQ_MIGRATION.md`。外部 `hrt-tool` 客户端位于单独的 Tools
  仓库，必须在检查 `hrt.pq` 后显式启用。
- Improves Tor/I2P and older-browser compatibility: shares are written
  uncompressed when `CompressionStream` is missing, and gzip decoding lazily
  loads `fflate` with the same 20 MiB/64 MiB ceilings when
  `DecompressionStream` is missing. The fallback is not in the PWA precache.
  改进 Tor/I2P 与旧浏览器兼容性：缺少 `CompressionStream` 时分享以未压缩形式
  写入；缺少 `DecompressionStream` 时按需加载 `fflate`，并保持 20 MiB/64 MiB
  解压上限。该回退块不进入 PWA 预缓存。
- Fixes a scope-handshake race where a signed-in account could persist the
  signed-out plan or supplies before every scoped value had reloaded. The
  account namespace now waits for all reloaded references to commit.
  修复作用域切换竞态：登录账户可能在所有作用域数据重新加载完成前，把未登录的
  用药计划或库存写入账户命名空间。现在会等待全部重新加载的数据提交后再持久化。
- Does not replace AES-256-GCM/PBKDF2, passkeys, OpenPGP, or TLS certificate
  PKI. Tor/I2P transport is not post-quantum; the health payload encryption is.
  不替换 AES-256-GCM/PBKDF2、通行密钥、OpenPGP 或 TLS 证书体系。Tor/I2P 传输
  本身不是后量子；后量子的是健康载荷的对称加密。
- Pins DOMPurify 3.5.1 through an npm override so `npm audit --omit=dev` stays
  clean for the PDF/Mermaid dependency chain.
  通过 npm override 固定 DOMPurify 3.5.1，使 PDF/Mermaid 依赖链的
  `npm audit --omit=dev` 保持无已知漏洞。

---

## 1.6.0-rc.8.5 — rc checkpoint (`release/1.6-rc8.5` → `release/1.6-rc`)

- Current stage rc8.5 (`1.6.0-rc.8.5`). This is a checkpoint on the rc line:
  rc8's donation-card redesign stays intact, and the checkpoint carries the
  signed-out inactive-mode import count fix and the storage-diagnostics auth
  gating. rc9 remains reserved for the cooperating maintainer's feature work;
  nothing here lands on `main`, and no tag or release is triggered.
  当前阶段为 rc8.5（`1.6.0-rc.8.5`）。这是 rc 线上的检查点：保留 rc8 的捐赠
  卡片改版，并包含未登录非当前模式记录导入计数修复与存储诊断授权门禁。rc9 仍
  留给合作维护者的功能工作；不会进入 `main`，也不会触发标签或发布。

## 1.6.0-rc.8 — donation card redesign (`release/1.6-rc`)

- Restructures the community-vote donation card around two clear choices. The
  Monero panel now shows a wallet-scannable QR code, the address in short
  monospace groups with the first and last four characters emphasised, and a
  copy button beside the label. The Trocador panel becomes a quieter secondary
  section with a Bitcoin row and labelled coin/network fields; the fee and
  custody notes sit under a single divider. No donation API, address, split or
  Trocador behaviour changed.
  将社区投票页的捐赠卡片重组为两个清晰选项。Monero 面板新增可被钱包扫描的
  二维码、按四位分组且突出首尾各四位的地址，以及标签旁的复制按钮。Trocador
  面板改为更安静的次级区域：Bitcoin 快捷入口、带标签的币种/网络输入，手续费
  与托管说明统一放在分隔线下方。未修改捐赠 API、地址、分配比例或 Trocador
  行为。

## 1.6.0-rc.7 — local data recovery (`release/1.6-rc`)

- Brings the signed-out record import to the rc line: after signing in, an
  empty account can explicitly import records saved while signed out; the
  signed-out copy stays on the device. Adds a read-only Account page that shows
  local and account-namespace counts and downloads an `hrt-*` JSON snapshot for
  recovery. Nothing is merged, uploaded, or deleted by the diagnostic page.
  This is the 1.5.5 fix for the 1.5.4 namespace-isolation reports; stable
  `main` remains 1.5.4.
  将未登录记录导入功能带到 rc 线：登录后，空账号可以显式导入未登录时保存的记录，
  未登录的副本仍保留在设备上。新增只读的账户页「本机数据诊断」，显示本地与账号
  命名空间计数，并可下载 `hrt-*` JSON 快照用于恢复。诊断页不会合并、上传或删除
  任何内容。这就是针对 1.5.4 命名空间隔离报告的 1.5.5 修复；稳定版 `main`
  仍为 1.5.4。

## 1.6.0-rc.6 — HRT guide (`release/1.6-rc`)

- New **HRT guide** under Settings → About, next to Everyday security and in
  the same reading layout. It opens with a disclaimer, then covers what
  hormone therapy does and how each form is taken (tablets swallowed or under
  the tongue, gel with what one ruler, pump or sachet holds, patches,
  injections and how to read a vial, testosterone blockers, progesterone,
  testosterone, missed doses, blood tests), the reactions newcomers ask about
  (the hard sore lump under the nipple, low mood, mania, sleepiness), the
  signs that need emergency care, and the evidence with its sources: 2
  guidelines (WPATH SOC8 and the Endocrine Society), product labels and 40
  papers, each paper with its PubMed id. Written in English, Russian and
  Simplified Chinese. The Chinese text is in an academic register, with
  author-year citations in the running text. Traditional Chinese and Cantonese
  readers get the Simplified Chinese text for now; other languages show the
  English one.
  新增 **HRT 用药指南**，位于 设置 → 关于，在“日常操作与安全”旁边，版式一致。
  开头是免责声明，随后讲清激素治疗能做什么、每种剂型怎么用（口服与舌下含服、
  凝胶一尺/一泵/一袋各含多少、贴片、注射与如何读懂药瓶浓度、抗雄、黄体酮、
  睾酮、漏服、抽血化验），新手最常问的反应（乳头下的硬块与胀痛、情绪低落、
  躁狂、嗜睡），需要立刻就医的信号，以及证据与出处：2 份指南（WPATH SOC8 与
  内分泌学会）、药品说明书和 40 篇论文（论文均附 PubMed 编号）。目前有英文、
  俄文和简体中文；中文版采用学术语体，正文内以“作者，年份”标注出处。繁体中文
  与粤语暂时显示简体中文，其他语言暂时显示英文。
- The article renderer moved from the security guide's page into a shared
  component so both guides use one layout; the security guide is unchanged.
  文章渲染器从安全指南页面抽成共享组件，两份指南共用同一版式；安全指南本身不变。
- The guide gained four short sections (liver and gallbladder, bleeding,
  interactions and surgery, sexual health and fertility) and folded the
  missing site, patch, tablet, blocker, progesterone and lab-timing cautions
  into the existing sections. English, Russian and Simplified Chinese stay
  identical section by section.
  指南新增四个小节（肝脏与胆囊、出血、药物相互作用与手术、性健康与生育），
  并把缺漏的皮肤部位、贴片、片剂、抗雄、黄体酮与抽血时点提示补入原有章节。
  英文、俄文与简体中文逐节保持一致。

## 1.6.0-rc.5.5 — rc checkpoint (`release/1.6-rc5.5` → `release/1.6-rc`)

- Current stage rc5.5 (`1.6.0-rc.5.5`). This is a checkpoint on the rc line:
  rc5 stabilization stays intact and the remaining literature-gap fixes
  continue gradually on the rc line. Nothing here lands on `main`.
  当前阶段为 rc5.5（`1.6.0-rc.5.5`）。这是 rc 线上的检查点：保留 rc5 的
  稳定化成果，其余文献缺口在 rc 线上逐步完善，不会进入 `main`。

## 1.6.0-rc.5 — stabilization checkpoint (`release/1.6-rc`)

- At rc5 (`1.6.0-rc.5`). rc6 – rc9 are reserved for another
  maintainer's feature work, so rc10 final review is deferred.
  rc5 阶段（`1.6.0-rc.5`）。rc6 – rc9 留给另一位维护者添加功能，
  因此 rc10 最终审查推迟。
- Stabilization work after `1.6.0-rc.1`: rate limits fail closed with a local
  fallback, raw HRT pairing is throttled and swept, trusted-IP password
  rechecks and share-key requests use the password bucket, WebAuthn rejects
  non-advancing counters, complete backups restore age-model settings, pellet
  release is derived from the saved dose, the Rust `url` crate is upgraded to
  2.5.9 with a non-blocking dependency-audit report, missing transmasc route
  labels are translated, and test/CI guards pin the simulation result contract,
  expected literature gaps, manual rc version bumps, and low-risk debt cleanup.
  `main` is unchanged at 1.5.4. Per-finding status is recorded in
  `docs/superpowers/2026-11-27-1.6-rc1-audit.md`.
  `1.6.0-rc.1` 之后的稳定化工作：限流在绑定缺失或抛错时改为拒绝并带本地回退，
  原始 HRT 配对增加限流与清理，可信 IP 密码复核和分享密钥请求改用密码限流桶，
  WebAuthn 拒绝不再递增的计数器，完整备份恢复年龄模型设置，药丸释放速率由已保存
  剂量推导，Rust `url` 升级到 2.5.9 并加入非阻塞依赖审计报表，补齐跨性别男性
  给药途径的缺失翻译，并新增测试/CI 守卫以固定模拟结果契约、文献缺口、手动 rc
  版本升级流程与低风险技术债清理。`main` 仍停留在 1.5.4。逐项状态见
  `docs/superpowers/2026-11-27-1.6-rc1-audit.md`。

## 1.6.0-rc.1

- First release-candidate update: version bumped to `1.6.0-rc.1` on the new
  `release/1.6-rc` line. This update documents the 1.6 review train in
  `docs/AI-GUIDE.md` and `wiki/AI-Contributors.md` and records the audit scope in
  `docs/superpowers/2026-11-27-1.6-rc1-audit.md`. No application behavior or
  wire format changed; `main` stays at stable 1.5.4. This is a beta line for
  testing and review, not for production.

  第一个发布候选更新：新的 `release/1.6-rc` 分支上版本升至 `1.6.0-rc.1`。本次更新在
  `docs/AI-GUIDE.md` 与 `wiki/AI-Contributors.md` 中记录 1.6 审查流程，并在
  `docs/superpowers/2026-11-27-1.6-rc1-audit.md` 记录审查范围。没有改变应用行为或
  传输格式；`main` 仍是稳定的 1.5.4。这是用于测试与审查的 beta 线，不用于生产环境。

## 1.5.4

- A security patch release. Changing MFA settings, passkeys, recovery codes or
  the password now requires the current second factor, not only the password.
  Revoking an HRT device also deletes its paired session, a paired token is
  bound to its device fingerprint and limited to the tool API, and a global
  storage budget stops account floods from filling D1 and denying every user.
  Adds migration `0014_storage_budget.sql`; no wire-format change.

  安全补丁版本。修改 MFA 设置、通行密钥、恢复码或密码时，除了密码之外还必须提供
  当前第二因素。撤销 HRT 设备会同时删除配对会话，配对 token 绑定设备指纹并限制
  在工具 API 内使用，全局存储预算会阻止账号洪泛填满 D1 导致所有用户无法写入。
  新增迁移 `0014_storage_budget.sql`；没有传输格式变更。

## 1.5.3

- A security patch release. `TRUSTED_IP_SOURCE` now defaults to `none`, so a
  self-hosted deployment no longer trusts a client-supplied
  `CF-Connecting-IP` or `X-Forwarded-For` header unless the operator
  explicitly chooses a source. The Docker entrypoint writes `none` unless the
  environment opts in, Cloudflare keeps `cf` in `wrangler.toml`, and unknown
  source values now fail closed. No database or wire-format change.

  安全补丁版本。`TRUSTED_IP_SOURCE` 现在默认是 `none`，自托管部署不会再默认信任
  客户端自己填写的 `CF-Connecting-IP` 或 `X-Forwarded-For` 头，除非部署者明确选择
  来源。Docker 入口在未显式设置时写入 `none`，Cloudflare 通过 `wrangler.toml`
  保留 `cf`，未知取值会直接失败关闭。没有数据库或传输格式变更。

## 1.5.2

- A security patch release. Share links now stop decompressing a snapshot once
  it passes 20 MiB, so a crafted link can no longer exhaust the recipient's
  browser memory. The Docker runtime disables Wrangler's Local Explorer and
  local observability APIs, which were reachable without authentication when
  the container listened on a LAN interface. npm and Rust dependencies were
  refreshed; `npm audit --omit=dev` is clean and `cargo audit` exits 0. No major
  framework migration is included.

  安全补丁版本。分享链接解压超过 20 MiB 时会立即停止，构造的链接不能再耗尽接收方浏览器内存。
  Docker 运行时会关闭 Wrangler 的 Local Explorer 和本地可观测性接口；容器监听局域网时，这两个接口
  原本无需认证即可访问。npm 与 Rust 依赖已刷新；`npm audit --omit=dev` 无漏洞，`cargo audit`
  退出码为 0。没有包含大版本框架迁移。

## 1.5.1

- A new look, drawn by hand. Every icon in the app is now its own, drawn with
  the same pen as the doodles, and the icon library it used before is gone.
  Injections are drawn as a syringe with real volume: the dose in a plump
  barrel, its underside in shadow, a glint along the top, the stopper and the
  plunger. Labs is a test tube with some depth too. Passkeys are drawn as the
  devices they live on, with no fingerprint or key anywhere. Buttons are
  capsules. Fields are lines that ink themselves in from left
  to right as you type, instead of boxes that light up. Nothing glows on focus
  or turns red on an error: the line under the field says what is wrong.

  全新的手绘外观。应用里的每个图标都换成了自己画的，和插画出自同一支笔，原先使用的图标库已经移除。
  针剂画成了饱满、有立体感的针管：针筒里的药液、背光的下侧、上沿的反光，还有胶塞和推杆。“检查”换成了
  有立体感的试管。按钮改成了胶囊形状。通行密钥画成它所在的设备，不再使用指纹或钥匙图标。输入框改成一条线，打字时
  墨线会从左往右画上，不再是会发光的方框；聚焦时不发光，出错时也不变红，错误写在线下的提示里。

- No more pop-ups. A question like "Delete this dose?" now appears as a line in
  the page right under what you pressed, with Keep it and Delete, and passwords
  are asked for the same way. Choices unfold in place as a list with a tick.
  The date picker is a small calendar that circles the day you pick. Editing a
  dose from the chart opens it in History, signing in happens on Account (and
  carries on to Share when that is what asked), the plan's questions run inside
  the page with the sidebar still there, and the disclaimer and the estimate's
  explanation have a page and a fold of their own.

  不再有弹窗。像“删除这条记录？”这样的确认，现在会作为一行文字出现在你刚按下的位置下方，配有
  “保留”和“删除”；需要输入密码时也是这样。选项会在原地展开成带对勾的列表。日期选择改成了小日历，
  选中的那天会被手绘的圈圈住。从曲线上编辑剂量会直接在“记录”里展开；登录统一在“账户”页完成，
  如果是“分享”要求登录，登录后会接着进入分享；添加用药方案的问题在页面内进行，侧边栏一直都在；
  免责声明和估算说明分别成了独立页面和原地展开的说明。

- Motion that says what changed. On a phone, opening a page slides it in
  over the one you were on and going back slides it away again; on a wide
  window the new page settles into place from a few pixels to the side. Pages
  never fade through each other, so nothing flashes. A tab chosen in the
  sidebar or the bottom bar is simply there: in the bottom bar the pill glides
  to the tab you tap, and the sidebar never moves. A button whose words change
  ("Copy" to "Copied", "Add dose" to "Cancel") keeps its size, keeps its icon
  right beside its words, and rolls one label into the other, the plus turning
  into a cross or the copy mark into a tick. Nothing bounces, a wait only shows
  its mark after 300 ms, and with reduced motion everything lands in place at
  once.

  有意义的动效。在手机上，打开页面会从侧面滑入盖住当前页，返回时再滑开；在宽屏上，新页面从旁边几个像素
  的位置轻轻落到位。页面之间不会互相淡入淡出，所以不会闪屏。在侧边栏或底部导航选中的页面会直接出现：
  底部导航的高亮胶囊会滑到你点的那一项，侧边栏始终不动。文字会变化的按钮（“复制”变“已复制”，“添加剂量”变
  “取消”）大小不变，图标紧挨着文字，文字会滚动切换，加号转成叉，复制图标变成对勾。没有弹跳；等待超过 300 毫秒才会出现转圈；
  开启“减弱动态效果”时，所有变化都会直接到位。

- Any rhythm on the plan (#161). Besides the usual ones, "Another rhythm" takes
  a whole number of days between doses (2 to 180) or of doses a day (2 to 8).
  Each step of adding a drug only waits on its own answer, so a half-typed
  rhythm can no longer strand the steps before it. Thanks to @NAKlama for
  asking, and to @xingqimiao, whose pull request #163 and its review mapped out
  what this needed.

  用药方案支持任意频率（#161）。除了常用频率，“其他频率”可以填写两次用药之间隔几天（2 到 180）
  或每天几次（2 到 8），都是整数。添加药物的每一步只检查这一步自己的答案，没填完的频率不会再卡住
  前面的步骤。感谢 @NAKlama 提出需求，也感谢 @xingqimiao 的 #163 和其中的审阅理清了需要做的事。

- Reminders in your own calendar. The plan page can save your plan as a
  calendar file. Open it, and your calendar app reminds you when each dose is
  due, at the time of day you usually take it. Nothing is sent anywhere, and
  saving it again after the plan changes updates the reminders instead of
  doubling them.

  用日历提醒自己。方案页可以把用药方案存成日历文件，打开后日历 App 会在每次该用药时提醒你，时间是
  你平时用药的钟点。不会发送到任何地方；方案改了之后再存一次，提醒会更新，不会重复。

- Clearer words. Settings has a short heading over each group, every title is
  in sentence case, facts are written as phrases ("4 mg of estradiol valerate")
  instead of being joined with dots, and the Chinese text addresses you as 你.

  文字更清楚。设置里每组都加了简短的小标题；英文标题统一为句首大写；信息不再用圆点拼接，而是
  写成短语；中文统一用“你”。

- Also in this release, merged since 1.5.0:
  - Sign-in and security. An account locks for a while after repeated failed
    sign-ins, except on devices that have signed in to it before, and passkey
    sign-ins count as such a device too. New passwords are checked against a
    stronger policy with a strength meter. Sign-in, share and F2F requests are
    rate-limited, a token signed with `alg: none` is refused with 401, private
    responses are never cached, and the Node runtime, dependencies, auth
    headers and Rust crates are patched (#119, #121, #122, #123, #135, #147,
    #152, #155, #156, #162).
  - Complete device backup: export and import everything on a device, with a
    preview that says what it adds, changes or skips and whether it came from
    this account (#129, #132). Stored doses no longer keep floating-point tails
    (#137).
  - Age adjustment (beta), under Settings: the year of birth adjusts how fast
    estradiol and testosterone are cleared (#138).
  - For self-hosting: the Docker image is built from source (#103), with a
    dependency checker and an installer script (#157); the hrt-tool
    command-line interface and its self-hosted transport (#133, #134, #141);
    and the F2F keyring for groups who meet in person, with escrow keys, a GPG
    keyring export and one-time CLI sign-in codes (#142, #143, #144, #148,
    #158). Self-hosters and the Cloudflare deployment need migrations `0007` to
    `0012` (the Docker image applies them on start).
  - Fixes: share links can expire as late as 2100 (#154); encryption and copy
    work on a self-host opened over plain http (#106); the shared record lists
    doses in one column like History (#114); the Overview reads doses that
    drift a little as one regimen (#160); the calibration plot stays readable
    with an extreme lab value (#162); the lab calibration exclusion message is
    right again (#136); buttons keep their size while busy or after copying (#164).

  这个版本还包含 1.5.0 之后合并的以下改动：
  - 登录与安全：连续登录失败后账户会暂时锁定，但曾经登录过的设备不受影响，通行密钥登录也算这样的
    设备；新密码按更严格的规则检查，并显示强度；登录、分享和 F2F 请求有频率限制；用 `alg: none`
    签名的令牌会被拒绝（401）；私密响应不再被缓存；Node 运行时、依赖、认证响应头和 Rust 依赖都已
    修补（#119、#121、#122、#123、#135、#147、#152、#155、#156、#162）。
  - 完整设备备份：导出、导入设备上的全部数据，导入前预览会写明新增、修改和跳过的内容，以及备份是否
    来自这个账户（#129、#132）。保存的剂量不再带浮点尾数（#137）。
  - 年龄调整（Beta），在设置里：出生年份会调整雌二醇和睾酮的清除速度（#138）。
  - 自行部署：Docker 镜像改为从源码构建（#103），并提供依赖检查和安装脚本（#157）；hrt-tool 命令行
    接口及其自托管传输（#133、#134、#141）；供线下见面小团体使用的 F2F 密钥环，支持托管密钥、导出
    GPG 公钥环和一次性命令行登录码（#142、#143、#144、#148、#158）。自行部署和 Cloudflare 部署需要
    执行迁移 `0007` 至 `0012`（Docker 镜像启动时会自动执行）。
  - 修复：分享链接最晚可设到 2100 年过期（#154）；用普通 http 打开的自托管站点上，加密和复制按钮
    可以正常使用（#106）；分享出去的记录像“记录”页一样单列显示（#114）；剂量时间略有漂移时，概览会
    当作同一个方案（#160）；遇到极端化验值时校准图仍然清楚可读（#162）；化验校准的排除提示恢复正确
    （#136）；按钮在处理中或复制后保持原来的大小（#164）。

---

## 1.5.0

- Labs on the chart now say how they compare with the model: tap or hover a
  lab's diamond and the readout adds the lab and how far above or below the
  model, before calibration, it is. Each lab in the Labs list shows how many
  hours after the last dose it was drawn, labs can note their test method
  (immunoassay or LC-MS/MS), and "Copy as table" copies every lab with its
  dose, sublingual hold time, timing, method and the model's estimate, to paste
  into a spreadsheet or an issue; nothing is sent anywhere. Testosterone labs
  get the same comparison in Masculinizing HRT.

  曲线上的化验点现在会显示和模型的对照：点一下或悬停在菱形上，读数会加上化验值，以及它比校准前的模型
  高或低多少。检查列表里每条化验会写出是用药后多少小时抽的血，还可以记下检测方法（免疫法或质谱法
  LC-MS/MS）。“复制为表格”会把每条化验连同剂量、舌下含服时间、间隔、检测方法和模型估算一起复制，
  方便贴到表格或 issue 里，不会发送到任何地方。男性化 HRT 下睾酮化验也有同样的对照。

- Share links are now end-to-end encrypted. The app encrypts the copy in your
  browser with a key that exists only in the link, after the `#`, so the server
  stores data it cannot read. Live links keep updating from any of your devices
  that can read your cloud backups. Links made before this keep working until
  they expire and are marked "Not encrypted" in the list; revoke and recreate
  one to encrypt it. You can also remove your avatar now, from the avatar page
  under Account. Self-hosters and the Cloudflare deployment need migration
  `0006` (the Docker image applies it on start).

  分享链接现在是端到端加密的。应用在浏览器里用一把只存在于链接 `#` 之后的密钥加密副本，服务器
  保存的是它读不了的数据。实时链接仍能从任何一台能读取你云备份的设备上继续更新。之前创建的链接
  在过期前照常可用，并在列表里标为“未加密”，撤销后重新创建即可加密。另外现在可以在“账户”的
  头像页面删除头像。自行部署和 Cloudflare 部署需要执行迁移 `0006`（Docker 镜像启动时会自动执行）。

- Added a Credits page under Settings, About. It credits LaoZhong-Mihari's
  original projects, the maintainer, contributors, the community resources the
  model draws on, and the open source software the app uses. It loads nothing
  from other sites, and it is in English in every language.

  在设置的「关于」里加了致谢页面：致谢小中（LaoZhong-Mihari）的原作、维护者、各位贡献者、模型参考的
  社区资料，以及应用用到的开源软件。页面本身不从其他网站加载任何内容，并且在所有语言下都显示英文。

- The app now tells you when a new version is out. It checks when it opens,
  when you come back to the tab, and every half hour, and shows a small line at
  the top with a Refresh button. It no longer reloads on its own, so nothing you
  are typing gets lost. Installs without a service worker (the desktop app, or
  a Docker install opened over plain http) behave as before.

  应用有新版本时会提示你了：打开时、切回页面时和每半小时检查一次，有新版本就在顶部显示一行提示和
  刷新按钮。它不会再自己刷新页面，正在填写的内容不会丢。没有 service worker 的环境（桌面版，或用
  普通 http 打开的 Docker 部署）和以前一样。

- Fixed Docker containers that would not start after upgrading from an image
  older than September 2026. Such a volume often has the 2FA secret column but
  not the newer replay-guard column, so migration `0005` failed on the column
  that exists. The reconcile step now adds the missing column first. It is the
  same step `npm run wrangler:migrate:reconcile` runs for Cloudflare.

  修复了从 2026 年 9 月之前的镜像升级后 Docker 容器起不来的问题：这类数据卷常常已有两步验证
  密钥那一列，却没有后来加的防重放那一列，迁移 `0005` 会因为已存在的那一列失败。对账步骤现在会
  先补上缺的那一列；Cloudflare 部署用 `npm run wrangler:migrate:reconcile` 运行的也是同一步。

- Made the app friendlier to use without changing its look. The system Back
  gesture now steps back through pages instead of leaving the app. A new dose
  starts on the drug and route used last. Confirms say what they will delete or
  replace, and import warns before it replaces records. History, the Overview
  plan and empty pages use the app's own drawings to tell doses and next steps
  apart. Tapping the running-low line opens Supplies, tapping a chart shows its
  values, and Labs lists results above the plot. The bottom tab for lab
  results is renamed from "Calibration" to "Labs" to match its page.

  在不改变外观的前提下让应用更好用：手机的返回手势会一层层退回，不再直接离开应用；新增剂量
  沿用上一次的药物和途径；确认框写清楚要删除或替换的内容，导入覆盖记录前会先提醒；用药记录、
  概览方案和空页面用应用自己的插画区分药物和下一步；点「快用完」那行直接进药量库存，点曲线能
  看到数值，检查页把结果列在图的上面；底部导航的「校准」改名为「检查」，与页面标题一致。

- Added a contributing guide, a code of conduct, issue and pull request
  templates, and a vulnerability reporting policy in `SECURITY.md`. The security
  history that used to live there moved into this file.

  新增贡献指南、行为准则、issue 与 PR 模板，并将 `SECURITY.md` 改写为漏洞报告政策；
  原先其中的安全改进记录移至本文件。

- Added unit tests for the dose and concentration math in `logic.ts`
  (`npm test`, run in CI). Problems they found, and gaps against published
  data, are recorded as expected failures under `tests/`; no calculation
  changed.

  新增 `logic.ts` 剂量与浓度计算的单元测试（`npm test`，已加入 CI）。
  测试中发现的问题以及与文献数据的差距，以预期失败的形式记录在 `tests/` 中，计算结果没有改动。

- Fixed the calculation problems those tests recorded. Patch removals end the
  patch that is actually on. The current level right after an oral or
  sublingual dose is no longer read off a coarse grid. Lab calibration reports
  the clearance it draws. Dose reminders read each injection ester on its own
  schedule, read cyproterone taken every few days by its daily average, and
  group doses by local day. Swallowed estradiol now goes through an estrone
  pool, so oral and sublingual levels no longer fall to almost zero between
  doses. Oral cyproterone acetate follows the Androcur label (100 mg peaks at
  about 285 ng/mL). Testosterone injections follow the Xyosted, Aveed and
  Nebido labels (100 mg/week of cypionate or enanthate averages about
  740 ng/dL instead of 430), also for anyone who saved the model parameters
  page before. Sublingual absorption is unchanged, but sublingual estradiol
  peaks are lower, most on the shorter hold times, because the swallowed part
  now rises slowly.

  修正了这些测试记录下的计算问题：贴片的移除记录会配给真正贴着的那一片；口服和舌下给药后的
  当前浓度不再从稀疏网格上读取；化验校准报告的清除率与画出的曲线一致；剂量提醒按每种注射酯
  各自的周期计算，隔几天服用的醋酸环丙孕酮按日均量计算，并按本地日期分组；吞下的雌二醇改为
  经过雌酮储库，口服与舌下在两次服药之间不再降到接近零；口服醋酸环丙孕酮按 Androcur 说明书
  计算（100 mg 峰值约 285 ng/mL）；睾酮注射按 Xyosted、Aveed 与 Nebido 说明书校准（每周
  100 mg 环戊丙酸或庚酸睾酮平均约 740 ng/dL，原为 430），以前保存过模型参数页的用户也会用上
  新值。舌下吸收参数未改，但舌下雌二醇的峰值变低，含服时间越短越明显，因为吞下的部分现在上升得慢。

- Updated dependencies so `npm audit` reports nothing, including a critical
  advisory in the test runner (Vitest 3 to 4). React's type packages match
  React 18 again, and `autoprefixer` is gone because Tailwind 4 adds the
  prefixes it needs. On Safari 17 and older, glass panels now keep their
  see-through look instead of falling back to a solid colour. The icon set
  (lucide-react) moved to 1.x, so a few icons are drawn slightly differently.

  更新依赖，`npm audit` 不再报告任何问题，其中包括测试工具中的一个严重级别漏洞（Vitest 3 升到 4）。
  React 的类型包重新与 React 18 对应；移除了 `autoprefixer`，Tailwind 4 会自行添加所需的前缀。
  在 Safari 17 及更早版本上，半透明面板不再退回为不透明的纯色。
  图标库 lucide-react 升级到 1.x，个别图标的画法略有不同。

## 1.4.2

- The desktop app can sign in again: API calls go to `VITE_API_ORIGIN` instead
  of resolving against the app's own protocol.
- Trackpad scrolling in Safari and the macOS app no longer waits on a
  non-passive wheel listener.
- Desktop icons regenerated from the current PWA icon.
- macOS builds are ad-hoc signed, and signed and notarized when Apple Developer
  ID secrets are configured.

## 1.4.1

- CI typechecks and builds every pull request and push to `main`, and checks
  that every file carries the same version.
- Pushing a `vX.Y.Z` tag on `main` builds the macOS and Windows installers and
  publishes a GitHub release.
- CodeQL scanning and weekly Dependabot updates.

---

## Earlier security hardening 早期安全加固

These changes were made before 1.4.1 and were previously listed in
`SECURITY.md`.

以下改进完成于 1.4.1 之前，原先记录在 `SECURITY.md` 中。

- **JWT secret validation.** The Worker used to fall back to a hardcoded secret
  when `JWT_SECRET` was unset. `validateJWTSecret()` now refuses to start
  without a secret, with one shorter than 32 characters, or with a known weak
  value.
- **Timing attack protection.** Admin credentials are compared with a
  constant-time `timingSafeEqual()` instead of `===`.
- **Rate limiting.** Login and registration are rate limited per client and
  return HTTP 429 with `Retry-After` when the limit is hit. This started as an
  in-memory limiter and now uses Cloudflare Workers rate limiting bindings
  (see `wrangler.toml`).
- **Input validation.** Usernames must be 3 to 30 characters of letters, digits,
  `_` or `-`; passwords must be 8 to 128 characters.
- **Content-Type validation.** JSON endpoints reject requests without a JSON
  `Content-Type`.
- **Username enumeration protection.** A wrong username and a wrong password
  both return the same "Invalid credentials" error.
- **Response headers.** JSON responses always carry
  `Content-Type: application/json`.
