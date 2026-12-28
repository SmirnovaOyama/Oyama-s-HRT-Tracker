# 社区资助页重构与投票功能移除设计

状态：已批准

## 目标与背景

项目已完成更名与托管站点关闭后的迁移，但应用内「社区资助」仍展示已经结束的 `funding-2026-11` 投票页面：页面主体是旧投票说明与结果，捐赠卡片只在投票结束后附带出现，且仍显示旧的 `30/30/40` 分配与旧项目团队历史。与此同时，仓库文档、页脚与测试中仍有旧 XMR/BTC 地址。

本次改造成立一个长期可用的 **Support / 捐赠页面**：

- 完全移除投票功能及相关数据：投票页面、投票提示条、设置入口状态、投票 API、共享规则、后台表创建与删除逻辑、旧投票测试、投票文案、旧投票数据。
- 明确说明项目当前的真实开销：VPS、域名、Cloudflare/自托管基础设施，以及开发与测试所需的 AI token 费用；说明捐赠完全自愿、不解锁任何功能。
- 公开展示当前资金分配：**40% @fantuanmtf（服务器/VPS 开销）、40% @SweetSophia、20% 项目开发与维护**。
- 明确声明：**捐赠不再属于旧项目团队，当前捐赠通过新的 XMR 地址及当前维护者配置接收**。页面不写出旧团队人名或旧 `30/30/40` 数字，只说明旧投票/旧方案已结束且不再适用。
- 统一公开捐赠地址为新的纯 XMR 地址：
  `868Nd59CYJhdBh1E2An4b99BffG99PBxL8tU9PDU3PxWeLAebFgSahD1kqw3t8PafDF48FTN9UF5Sfj3WpYdHkPxEMdShJJ`
  删除仓库中公开的 BTC 地址及所有旧 XMR 示例/页脚地址（仅保留 Git 历史；代码与测试夹具同步替换为新地址）。
- 保留 Trocador 换币捐赠能力：其他币种通过 Trocador 转换为 XMR，使用同一个新 XMR 地址作为 payout；实测 Trocador AnonPay API 使用该地址创建发票返回 HTTP 200（发票 `ns9VOHMXLP`）。
- 清理旧文档与旧投票数据引用，确保当前文档、Wiki、API 文档、README 与代码一致。

## 非目标

- 不部署、不修改线上 D1/Cloudflare 配置，不发布新版本、不发布 Wiki；本次只交付代码、文档与 PR。
- 不修改历史 Git 记录或已归档的 `docs/superpowers/*` 设计/计划历史；不删除 `donation_trades`（Trocador 交易/webhook 审计账本）。
- 不改变其他功能、认证流程、同步/备份兼容性或项目版本号（保持 `1.6.0`）。
- 不在自动化测试中访问真实 Trocador 网络；真实 API 连通性已验证一次，自动化覆盖使用 mock 与 URL 构造验证。
- 不恢复托管站点或引入新域名；页面/文档只描述当前自托管与捐赠方式。

## 约束

- 新的公开 XMR 地址是唯一公开地址，同时作为 Trocador payout；现有服务端「公开地址与 payout 必须不同」的隐私限制按用户明确选择放宽，并删除 D1 中可编辑的旧地址配置。
- 捐赠页面无需登录即可访问，不显示投票资格、倒计时、投票结果或登录引导；设置中的 Support 入口始终可见并直接打开该页面。
- `POST /api/donation/invoice` 与 `POST /api/donation/webhook` 保留；发票创建限流（10/min）、10 秒超时、Trocador 域名校验与 webhook 密钥校验保持有效。
- 清理旧投票数据通过新的前向迁移完成，不修改已应用的 `0013`/`0016`/`0017` 迁移文件。
- 遵循现有 Prettier、TypeScript、Vitest/Playwright 约定；不新增依赖；不添加 AI 生成/Co-Authored-By 提交信息。

## 方案比较

- **方案 A（保留投票后端，仅替换页面，推荐过但未选）**：把旧投票 UI 改成捐赠页，但保留 `/api/vote`、共享投票规则与旧表。改动较小，但保留大量不再使用的投票代码/API 与旧数据，容易继续在文档和测试中留下旧投票概念。
- **方案 B（完整移除投票，已选）**：删除投票 UI/提示/入口状态/API/共享规则/后台逻辑/测试/文案，替换为纯捐赠页；删除旧管理端捐赠地址配置；新增迁移清理旧投票表与地址表；清理旧文档与旧地址。边界清晰，页面与数据模型符合当前维护者与捐赠归属，代价是投票 API 与历史投票记录不再可访问，因此需要显式迁移并同步清理文档。
- **方案 C（最小改动，未选）**：只在旧页面隐藏投票区块并补捐赠文案。改动最少，但遗留死代码、旧提示条与旧轮播徽标，且无法满足完整清理要求。

## 详细设计

### 1. 新 Support 页面与导航

- 用新的 `Support` 页面替换 `CommunityVote` 页面（建议文件名 `src/pages/Support.tsx`）；内部导航 key 从 `settings-community` 改为 `settings-support`。
- `Settings` 的 Support 行始终显示并打开 Support 页面，不再根据投票时间/状态切换文案；移除 `settings.community` 导航项、投票开启徽标与 Overview 中的 `CommunityVotePrompt`。
- 移除 `useAccountFlows` 中的 `communityVoteReturn`、`openCommunityVote`、`signInForCommunityVote` 及登录原因 `'vote'`；Support 页面无需登录。
- 页面结构（移动端优先，沿用现有设计系统与 Card 风格）：
  1. 返回按钮与标题（如「支持 Transgender HRT Tracker」）。
  2. 简短说明：项目免费、自托管、无付费墙；捐赠用于覆盖持续开销，不影响功能使用。
  3. 开销说明卡片：VPS 服务器、域名、Cloudflare/自托管费用（Workers Paid 约 $5/月足以支持登录/数据库查询）、开发与测试 AI token 开销。
  4. 当前分配卡片：40% @fantuanmtf（服务器开销）、40% @SweetSophia、20% 项目开发与维护；并说明旧投票已结束、旧分配方案不再适用（不写旧比例数字）。
  5. 归属声明：捐赠不再属于旧项目团队，当前捐赠由现维护者接收（不写旧团队人名）。
  6. 直接 XMR 捐赠卡片：新地址二维码（`monero:` URI）、分组地址显示、复制按钮；注明仅展示 XMR 直捐地址。
  7. Trocador 换币卡片：复用现有币种/网络选择与发票创建流程，调用 `POST /api/donation/invoice` 后将用户带到返回的 Trocador 支付 URL；展示加载/错误/超时状态，说明第三方换币与仅支持转换为 XMR。
- 页面不轮询 `/api/vote`、不调用认证接口；不展示旧投票文案、旧分配数字或旧团队人名。全局历史/归属文件中的 `SmirnovaOyama` 引用按第 4 节保留，不做全仓库字符串禁令。

### 2. 捐赠常量与服务端

- 新增 `src/shared/donation.ts`：
  - 导出唯一公开 XMR 地址常量 `DONATION_MONERO_ADDRESS = '868Nd59...'`。
  - 如页面复用分组/QR 逻辑，继续使用 `src/utils/donationAddress.ts`（或现路径）并补新地址测试。
  - 可选导出当前分配比例/币种列表常量，仅作为 UI 展示数据，避免散落硬编码。
- 简化 `src/services/donation.ts`：保留 `DonationInvoice` 类型与 `donationService.createInvoice(ticker, network)`；删除 `get()`、管理端保存/读取及相关类型与 `GET /api/donation` 调用。
- 简化 `src/server/donation.ts`：
  - 删除 D1 `donation_addresses` 表创建/读取/校验/管理逻辑、legacy 比特币列与“双地址不同”校验；改为使用 `DONATION_MONERO_ADDRESS` 常量作为公开与 Trocador payout 地址。
  - 保留 `validateMoneroAddress`（用于常量/测试/发票合法性校验）、`donation_trades` 表与 `upsertDonationTrade`、webhook 解析逻辑。
  - `GET /api/donation` 与 `/api/admin/donation` 路由删除；`POST /api/donation/invoice` 直接使用新常量构造 Trocador 请求；`POST /api/donation/webhook` 与 `TROCADOR_WEBHOOK_KEY` 行为保持不变。
  - Trocador `buildAnonPayUrl` 的 `address` 参数使用新地址；其他参数（name、description、min_kycrating、webhook 等）保持现有行为。
- 删除管理端 `src/pages/admin/DonationPanel.tsx`、管理端 donation category/路由/缓存/文案与 `GET/PUT /api/admin/donation`；管理端其他功能不受影响。
- 更新 `src/server/worker.ts`、`src/server/routes/public.ts`、`src/server/routes/userProfile.ts`、`src/server/routes/admin.ts` 等：移除投票路由、投票 schema/删除逻辑与捐赠地址配置路由；删除账户时不再触碰已移除的投票表。
- 不修改 `src/data/updates.ts` 中托管站点关闭的历史通知（属于历史事实），但移除其中旧捐赠地址（如无则不改）。

### 3. 删除投票功能与旧数据

- 删除文件：
  - `src/pages/CommunityVote.tsx`
  - `src/components/CommunityVotePrompt.tsx`
  - `src/shared/communityVote.ts`
  - `src/utils/communityVote.ts`
  - `src/server/communityVoteServer.ts`
  - `tests/communityVote.test.ts`
  - `tests/voteErrorOrder.test.ts`
  - `docs/community-vote.md`
- 更新 `src/pages/Home.tsx`、`src/app/AppViews.tsx`、`src/app/useAccountFlows.ts`、`src/hooks/useAppNavigation.ts`、`src/pages/Settings.tsx`、`src/routes/lazyPages.ts`、`src/components/Doodle.tsx` 等对旧页面/提示/登录原因/view key 的引用，统一迁移到 `settings-support` 与 Support 页面。
- 新迁移 `migrations/0022_drop_vote_and_donation_addresses.sql`：
  - `DROP TABLE IF EXISTS community_vote_ballots;`
  - `DROP TABLE IF EXISTS donation_addresses;`
  - 保留 `donation_trades`；不改写 `0013`/`0016`/`0017` 历史迁移。
  - 说明：旧投票与地址配置数据会在应用新迁移后从 D1 删除；本次 PR 不执行线上迁移。
- 清理所有旧投票/旧地址文案与测试引用；i18n 文案从 `vote.*` 改为 `support.*`（以及 `settings.support.*`）。当前只有 `en, zh, zh-TW, ru, uk` 包含 `vote.*`/`settings.support.*` key：在这 5 个 locale 中替换/删除旧投票文案并新增 Support 文案；`ja, ko, tr, yue` 沿用现有回退机制，不强制新增原生 key。删除全部旧投票 key，保留非投票功能的 i18n 不变。

### 4. 文档与 Wiki 清理

- 同时更新中英文 README、`docs/README.zh-CN.md`、`docs/DONATE.md`、`docs/DONATE.zh-CN.md`：
  - 公开地址统一为新 XMR 地址，删除公开 BTC 地址与所有旧地址；
  - 说明当前 40/40/20 分配、VPS/域名/Cloudflare/开发 AI token 开销、捐赠自愿/不影响功能、旧投票已结束且不再属于旧项目团队；
  - 删除旧投票 30/30/40 历史说明（按“旧文档清理”要求）；
  - 保留 Cloudflare 自托管说明与 Workers Paid 约 $5/月建议。
- 清理 `wiki/_Footer.md` 中的旧 Monero/BTC 地址，改为新 XMR 地址；保持其他社区链接与 MIT 声明。
- 清理 `docs/MIGRATION.md`、`docs/MIGRATION.zh-CN.md`、`wiki/Migration.md` 中旧投票/旧分配/旧捐赠地址段落；保留更名迁移所需的数据兼容性、旧备份格式、Docker、安全指纹等说明。
- 更新现行文档中因本次改动而过时的说明：
  - `docs/AI-GUIDE.md`、`wiki/Developers.md`、`wiki/Architecture.md`、`wiki/Usage.md`、`wiki/Deployment-Cloudflare.md`、`wiki/Deployment-VPS.md`、`wiki/Home.md`、`wiki/_Sidebar.md`：移除当前投票入口/Admin Donation 描述，更新 API 表（删除 `/api/vote`、`/api/vote/me`、`GET /api/donation`、`/api/admin/donation`，保留 `/api/donation/invoice` 与 `/api/donation/webhook`），迁移计数由 `0000`–`0021`（22 个）更新为 `0000`–`0022`（23 个），并移除 community vote / donation addresses 表描述。
  - `docs/CHANGELOG.md` 增加 Unreleased 条目记录本次改动；删除 `docs/community-vote.md`。
- 历史记录豁免：以下文件作为史料保留，不因旧投票/旧团队字样改写（测试/审计需豁免这些路径以及历史迁移文件）：
  - `docs/superpowers/*`（包括已有更名设计/计划中的旧投票兼容史料）
  - `migrations/0013_community_vote.sql`、`migrations/0016_donation_addresses.sql`、`migrations/0017_donation_trocador.sql`（不改写历史迁移；旧数据由新迁移 0022 清理）
  - `docs/CHANGELOG.md` 中 `1.6.0` 及更早的历史发布段落
  - `wiki/Recent-Updates.md`、`wiki/AI-Contributors.md`
  - `docs/source-file-audit-2026-11-05.md`、`docs/smoke-test-*`、`docs/todo/plan.md` 等历史审计/测试快照
  - `src/data/updates.ts` 中既有历史更新条目
- 旧投票相关当前文档链接、测试夹具中的旧地址需清理；历史豁免文件中的 `SmirnovaOyama` 归属/旧仓库链接不删除。

### 5. 错误处理、边界与兼容性

- Trocador 发票创建失败/超时/返回非法 URL 时，页面显示明确错误并允许重试；不泄露内部错误细节。
- 地址常量在运行时/测试中校验（Base58、前缀 42、Keccak 校验、长度 95）；服务端若不通过校验则拒绝发票请求并记录错误。
- 无需登录即可打开 Support 页面与创建发票；保留现有 API 限流，避免滥用 Trocador 调用。
- 旧备份格式、存储键、站点关闭检测、云资源名等更名兼容逻辑保持不变。
- 迁移只删除投票表和地址配置表，保留用户账户/健康数据与交易账本；重复执行迁移安全（`IF EXISTS`）。

### 6. 验收与测试

- 单元测试：
  - 新地址常量为合法 Monero 地址且与文档/页面引用一致；
  - `buildAnonPayUrl`/`createAnonPayInvoice` 使用新地址作为 payout，并保持 Trocador 参数、超时、错误路径与域名校验；
  - 投票共享规则/后端处理器测试删除，新增静态/结构测试确认 `/api/vote`、`/api/vote/me`、`/api/admin/donation` 不再注册，Support 页面与 Settings 不依赖登录/投票状态；
  - i18n 测试确认新增 Support 文案存在、旧 `vote.*` 与旧地址不再出现（存在 `vote.*` key 的 5 个 locale 均清理）；回退语言不受影响；
  - 迁移文件断言存在 `community_vote_ballots` 与 `donation_addresses` 的 `DROP TABLE IF EXISTS` 且保留 `donation_trades`。
- 文档测试/审计：当前文档、源码、README、Wiki、页脚中不再出现旧 XMR/BTC 地址、旧投票/旧归属表述；旧 `30/30/40` 与旧团队人名仅允许出现在第 4 节列出的历史豁免文件及必需的历史归属/更名迁移说明中；`docs/community-vote.md` 删除；API 文档不再列投票/管理端捐赠/`GET /api/donation` 接口；迁移计数与当前一致。
- 验证命令：`npm run format:check`、`npx tsc --noEmit`、`npm test`、`npm run build`；如环境支持，运行相关 Playwright/E2E（使用已缓存的 Chromium 可执行路径），记录任何环境限制。
- PR：从 `main` 创建功能分支，按任务拆分提交并创建 PR；不推送至其他远端、不发布 Wiki、不执行生产部署或 D1 迁移。

## 留给实施者的决定

- 新页面组件拆分粒度与样式细节（沿用设计系统即可）。
- 新增/替换 i18n key 的具体层级与各语言自然措辞（需覆盖全部 locale 且不保留旧投票 key）。
- Support 页面 Trocador 币种/网络表单的组件拆分与错误提示细节。
- 测试文件组织与静态断言的具体写法（在不引入新依赖前提下）。
