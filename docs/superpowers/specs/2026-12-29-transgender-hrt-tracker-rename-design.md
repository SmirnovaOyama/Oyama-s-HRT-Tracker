# Transgender HRT Tracker 项目更名设计

日期：2026-12-29
状态：已批准

## 背景与目标

原项目 Oyama's HRT Tracker 的托管站点 `hrt.mahiro.uk` 已关闭（仅保留数据下载），原维护仓库经 `fantuanmtf` 接管并更名为 `fantuanmtf/Transgender-HRT-Tracker`，后续由社区共同维护。旧发布签名密钥已被撤销，并公布了新的发布签名指纹。

本次更名的目标是：

- 将**用户可见的项目品牌**统一为 **Transgender HRT Tracker**（仓库名、URL、文档：`Transgender-HRT-Tracker` / `https://github.com/fantuanmtf/Transgender-HRT-Tracker`）。
- 按用户选定的**全量重命名**方案，同步重命名项目自身的技术标识（npm/Cargo 包名、Tauri identifier、Docker 项目/容器/镜像名、CSS token 文件、导出文件名、日历 UID、Tauri/PWA metadata 等），并保留**旧数据的向后兼容读取/导入**。
- 提供中英双语的迁移说明（`docs/` 与项目 `wiki/` 源文件），讲清旧站关闭、仓库/域名/签名密钥变化，以及各类用户数据如何无损迁移。
- 同步更新**当前捐赠分配政策**：`@fantuanmtf` 35%、`@SweetSophia` 40%、项目开发与维护 25%（`@SweetSophia` 负责域名与 Cloudflare 相关投入）。历史社区投票页面/数据保留原样，不篡改已结束投票记录。
- 保持第三方归属、MIT 版权与历史记录不变；不夸大尚未发生的事（新域名/新公开实例未上线、新仓库尚无 release、新 wiki 尚未初始化、新签名公钥尚未随仓库发布）。
- Cloudflare 部署配置由 `@SweetSophia` 负责（外部操作，不在本次代码/文档改动中执行）；文档可记录讨论结论：Workers Paid（USD $5/月）计划足以覆盖登录与数据库查询等需求，作为自建部署建议。

## 非目标

- 不部署站点、不修改 Cloudflare/GitHub 远端设置、不 push、不发布 GitHub Wiki、不创建 release、不改仓库 homepage/topics。
- 不改变托管服务关闭状态，不恢复 `hrt.mahiro.uk`，不把 `trans-core.de` 写成已上线域名。
- 不调整 Monero/BTC 等收款地址，不改写已结束的 2026-11 社区投票选项、票数、数据库 `split_choice` CHECK 约束或测试夹具；历史分配记录保留，当前分配政策在 DONATE/README/wiki/迁移文档与必要的新页面文案中体现。
- 不重写历史文档/历史 PR 链接与历史 release notes（保留可追溯性）；不修改 CHANGELOG 中已发布版本的旧名称，只更新当前仓库/下载入口链接。
- 不升级版本号（保持 v1.6.0）。
- 不重新设计界面或视觉风格；保留双色字标结构与对 Oyama Journal 的设计灵感归属。

## 约束

- 旧备份格式 `oyama-hrt-complete-backup`、旧 ICS `UID` 后缀、旧本地存储与旧站点关闭检测已有用户数据，必须继续可读/生效。
- 新仓库 GitHub Issues 已关闭：面向用户的反馈/贡献入口改到仓库主页/PR/安全公告，不再指向旧 issue 列表或 `xunxun` 旧仓库。
- `xunxunProjects/Oyama-s-HRT-Tracker-Tools` 是独立的现存仓库，未被更名；文档保留其真实 URL，仅更新展示名称/说明，不伪造新地址。
- 新 GPG 指纹仅使用需求中提供的 `74E9A1F9139AE1037205C2C97F48C5124D0D5298E1869D676960F8D2ACE56096`；旧指纹使用已从 v1.6.0 公钥文件验证的 `D8673DAE5E8222E597564DC20BAE60175E7820DB`。不编造公钥下载文件或未发生的签名事实。
- 遵循 `docs/AI-GUIDE.md`：Prettier 格式；提交信息简短祈使句；不加 AI 生成署名/Co-Authored-By；不改版本号；不提交密钥。

## 方案比较

- A. 仅兼容性优先的保守更名：只改品牌文案与文档链接，保留旧内部标识。改动小，但不满足用户选定的技术标识统一，旧名仍散落在包名、产物和界面导出中。
- B. 仅文档/文案更名：不触碰代码与构建配置，无法消除旧品牌，也无法迁移桌面端数据目录等变化。
- C. **全量重命名（已选）**：统一品牌与项目自身技术标识，同时新增旧格式识别/导入兼容、桌面端与 Docker 升级指引。改动面大但边界清晰，并有测试与迁移文档兜底。

## 命名决策

| 项目                                    | 新值                                                                                                                                                             |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 展示名                                  | Transgender HRT Tracker                                                                                                                                          |
| 仓库/URL                                | `fantuanmtf/Transgender-HRT-Tracker`                                                                                                                             |
| npm 包名                                | `transgender-hrt-tracker`（含 lockfile 根包名）                                                                                                                  |
| Tauri `productName` / 窗口标题 / 应用名 | Transgender HRT Tracker                                                                                                                                          |
| Tauri identifier                        | `com.fantuanmtf.transgenderhrttracker`                                                                                                                           |
| Cargo 包名                              | 保持 `hrt-tracker`（仅内部 crate 名，非用户可见；避免无意义改动）或与 npm 一致由实施者按构建安全选择——优先保持 Cargo 包名不变，只改 description/authors 等元数据 |
| CSS tokens 文件                         | `src/styles/transgender-hrt-tokens.css`（全量更新 import、测试、文档引用）                                                                                       |
| ICS PRODID                              | `-//Transgender HRT Tracker//Plan//EN`                                                                                                                           |
| ICS UID 后缀                            | 新导出使用 `@transgender-hrt-tracker`；导入/解析继续接受 `@oyama-tracker` 旧 UID                                                                                 |
| 日历/导出文件名                         | `transgender-hrt-tracker-YYYY-MM-DD.png` / `transgender-hrt-tracker-${year}.png` / `transgender-hrt-plan.ics`                                                    |
| 完整备份格式                            | 新导出 `transgender-hrt-complete-backup`；导入同时接受 `oyama-hrt-complete-backup`                                                                               |
| Docker 项目名                           | `transgender-hrt-tracker`                                                                                                                                        |
| Docker 容器/服务名                      | `transgender-hrt-tracker`                                                                                                                                        |
| 本地镜像 / GHCR                         | `transgender-hrt-tracker:local`；注释与发布配置指向 `ghcr.io/fantuanmtf/transgender-hrt-tracker`（工作流继续用 `github.repository`）                             |
| 联系邮箱占位替换                        | `drawer.model_confirm` 等本地化字符串中的 `mahiro.uk` 改为通用占位符并在代码中替换为实际 origin host                                                             |

## 必须保留的兼容性标识

- 所有 localStorage/IndexedDB 键（如 `hrt-*`、`app-*`、`auth_*`、`enc_key`、`hrt-u<id>-*`、`app-onboarded`）不变。
- 旧站点关闭检测 `src/shared/siteClosed.ts` 继续拦截 `hrt.mahiro.uk` 及旧 workers.dev 域名；新站点/本地/新域名不误伤。
- 完整备份：新导出写新格式；导入时按备份内 format 判断并兼容旧格式，包括旧格式的 `sourceAccount` 账户标签派生（`sha256('oyama-hrt-complete-backup/account/' + owner)`）。新格式使用新前缀派生。旧备份导入后数据正常恢复，并可在下次导出时升级为新格式。更新相关单元/E2E 测试与备份测试向量文档。
- ICS：新生成使用新 PRODID/UID 后缀；已有 ICS 导入/读取仍接受旧 UID 后缀，避免重复导入失败或兼容性回退（按现有解析逻辑实施）。
- Cloudflare 部署基础设施：`wrangler.toml` 的 Worker `name = "hrt-tracker"`、D1 `database_name`/ID、R2 bucket 名与绑定名全部保持不动，避免已有部署产生新 Worker/新数据库或丢失数据；部署与迁移文档说明它们属于部署实例资源、不随品牌更名而迁移（Worker 名/数据库名/桶名是资源身份，不是用户可见品牌）。
- 桌面端：Tauri identifier 变更会切换 WebView 数据目录，旧桌面数据不会自动出现。迁移文档明确要求先在旧版导出完整备份，再在新版导入；新版 `tauri.conf.json` CSP 去除失效的 `hrt.mahiro.uk`，保留本地/必要连接源。
- Docker：数据位于绑定挂载 `./data`；迁移文档要求停止旧项目/旧容器后在新 compose 项目复用同一 `./data` 目录，不删除数据卷；脚本在检测到旧 `oyama-hrt` 项目/`hrt-tracker` 容器时给出明确升级提示（或安全停旧启新），测试覆盖新项目名与旧项目识别。
- 服务端与构建默认值不得再指向失效的 `hrt.mahiro.uk`：`hrtPairing` 回退到请求 origin 或显式配置；`VITE_API_ORIGIN` 不再以旧站作为默认，构建/运行时采用显式变量或安全的相对/空回退（实施时按现有 API client 行为选择并测试）。
- 第三方归属保留：MIT LICENSE 版权、原算法作者 LaoZhong-Mihari、Oyama Journal 设计灵感注释、历史贡献者/捐赠相关个人姓名（SmirnovaOyama/fantuanmtf/SweetSophia）的归属不变；只将**项目品牌/仓库链接**与**当前捐赠分配**改为新值。
- 当前捐赠分配（新）：`@fantuanmtf` 35%、`@SweetSophia` 40%（承担域名与 Cloudflare 投入）、项目开发与维护 25%。`docs/DONATE.md`、`docs/DONATE.zh-CN.md`、`README.md`、`docs/README.zh-CN.md`、wiki 与迁移文档统一使用此比例，并说明 2026-11 投票与旧 30/30/40 分配属于历史记录；不改写历史投票代码/数据库约束/测试数据。
- 内部设计系统名称（`design/system/README.md`、`.cursor/rules/design-system.mdc` 中的 “Oyama design system / Oyama Tracker 设计系统”）属于本项目品牌，改为 “Transgender HRT Tracker design system / Transgender HRT Tracker 设计系统”；Oyama Journal 作为灵感来源的归属说明保留。
- 独立工具仓库 `xunxunProjects/Oyama-s-HRT-Tracker-Tools` 在文档正文中统一以 **HRT Tracker Tools** 指代，同时保留其真实仓库名与 URL，并注明该独立仓库暂未更名。

## 实施范围

### 1. 应用品牌与元数据

- 更新界面字标（Wordmark，两色结构新拆分如 `Transgender` + `HRT Tracker`）、Sidebar、Onboarding、Home/YearReview 图片名称与文件名、PicturePage 本地存储 KEPT 键名之外的用户可见文字、Plan 下载名、PDF 页脚/creator、页面 `<title>`/OG/Twitter、PWA manifest、`index.html`、`vite.config.ts`。
- `og:image` / `twitter:image` 不再硬编码失效域名；改为相对路径或待有正式域名后再设绝对地址（实施时选不破坏社交预览且不指向死链的方案）。
- 更新 `design/og/og.html`、`design/readme/hero.html` 等设计源文件中的旧品牌；如本环境可安全渲染则重新生成对应图片，否则至少更新源文件并在结果中说明未重生成的图片。
- 更新 `public/` 中若有旧品牌的内嵌资源引用检查（不盲改二进制）。
- 10 个 locale 中所有旧项目名/域名占位字符串全部更新；保留自然翻译与术语一致性，Prettier/类型检查通过。
- 更新 `src/server/trocador.ts` 注册名称、`hrtPairing.ts` 默认 origin；服务端相关测试同步更新。

### 2. 构建、桌面与部署脚本

- `package.json`/`package-lock.json` 根包名、`src-tauri/tauri.conf.json`（productName/title/identifier/CSP）、`src-tauri/Cargo.toml`（description/authors）、`src-tauri/Cargo.lock` 中如有旧包名同步更新。
- `compose.yaml`、`Dockerfile`、`scripts/docker-install.sh`、`Dependency-Detection.sh`、`.github/workflows/docker-publish.yml`、发布工作流中应用名、macOS 应用路径、旧域名默认值。
- 更新 `tests/deploymentScripts.test.ts`、`tests/pdfReport.test.ts`、`tests/planRhythm.test.ts`、`tests/siteClosed.test.ts`、`e2e/year-review.spec.ts`、`e2e/helpers.ts`、`e2e/complete-backup.spec.ts` 及新增的旧备份格式/旧 Docker 项目/ICS 兼容单测。
- 更新 `docs/AI-GUIDE.md`、设计/工具接口文档中对旧 CSS 文件名、包名、Tauri identifier、备份格式的引用；确保 AI/开发者入口反映新名称与迁移文档位置。

### 3. 文档与 Wiki

- 更新 `README.md` 与 `docs/README.zh-CN.md`：名称、fork/下载/克隆/工具/贡献链接、已关闭 Issues 的替代入口、旧站关闭与更名说明、迁移文档入口；当前捐赠分配改为 35% @fantuanmtf、40% @SweetSophia、25% 项目开发，Monero 等收款地址不变。
- 更新 `docs/DONATE.md` / `docs/DONATE.zh-CN.md`、`docs/Algorithm Explanation.md`、`docs/CHANGELOG.md` 当前入口链接、`.github/SECURITY.md`、`CONTRIBUTING.md`、`CODE_OF_CONDUCT.md`、issue/PR 模板中当前项目名与仓库链接（保留历史版本记录与个人归属）。DONATE 资金用途说明可准确写明 `@SweetSophia` 负责域名与 Cloudflare 投入，以及自建推荐 Workers Paid $5/月（来自协作讨论）
- **新增迁移文档**：
  - `docs/MIGRATION.md` 与 `docs/MIGRATION.zh-CN.md`（或一份中英双语文件，由实施者选择更易维护并与现有 README 双语结构一致的方式；优先双语独立文件以匹配现有习惯）。
  - 内容：旧站关闭与仅数据下载；旧/新仓库与重定向关系；新项目定位与社区维护；新旧名称/包名/Tauri identifier/Docker 名/备份格式/日历 UID 映射；浏览器用户（本地数据原样保留，导出/导入备份升级格式）；桌面端（先旧版导出完整备份→安装新版→导入；旧数据目录不自动迁移）；Docker 用户（停止旧 stack，复用 `./data`，镜像/项目名变化）；日历用户（重新导出订阅/文件，旧 UID 兼容）；签名密钥轮换（旧指纹已撤销，新指纹仅按公布值列示，说明应如何核对）；托管实例/自建部署注意事项；工具仓库仍在旧地址；不宣称新域名已上线。
- 更新 `wiki/` 源文件（`Home.md`、`_Sidebar.md`、`_Footer.md`、`Security*.md`、`Developers.md`、`Local-Tool.md`、`Deployment*.md`、`Usage.md`）：当前名称与链接改新；`Recent-Updates.md` 保留历史 PR 链接，只更新当前仓库/命令/入口；新增 `wiki/Migration.md`（或对应命名）呈现迁移说明并从中英入口互链，在侧边栏/页脚可达。
- 更新 `scripts/publish-wiki.sh`：默认优先发布到 `origin`（新仓库）而非旧 `upstream`，支持显式 `WIKI_URL`/远端覆盖，更新帮助文本与旧仓库说明；不实际执行发布。

### 4. 安全与签名说明

- `.github/SECURITY.md` 与 wiki 安全页：更新维护者/仓库链接；明确旧发布签名密钥指纹 `D8673DAE5E8222E597564DC20BAE60175E7820DB` 已撤销，不再信任旧签名或仅凭旧 key 文件验证；列出新指纹 `74E9A1F9139AE1037205C2C97F48C5124D0D5298E1869D676960F8D2ACE56096` 作为后续发布核验依据。当前无已验证的新公钥下载位置/keyserver 身份，因此文档**只说明**：在维护者随未来 release 发布公钥后，用 `gpg --show-keys`/指纹核对必须与上述指纹一致，再验证产物；不编造公钥文件名、链接、keyserver 地址或已签名事实。
- 修正文档中旧 key 文件名与实际 release 资产名不一致的历史说明（在迁移/安全文档中诚实标注）。

## 验收标准

1. 除明确列出的兼容性字符串、历史文档链接、第三方归属与测试夹具外，`Oyama` 旧项目品牌不再出现在用户可见界面、当前文档/README/wiki 当前入口、包/构建元数据与脚本输出中（以 ripgrep 清单核对）。
2. 新导出使用新名称、新文件名、新 ICS PRODID/UID、新备份 format；旧备份（含旧 account tag）可导入且数据一致，旧 ICS UID 仍兼容；旧站点域名仍被关闭检测拦截。
3. Tauri/Docker/发布脚本与测试对齐全量新命名；无失效 `hrt.mahiro.uk` 作为默认 API/图片/CSP 入口。
4. 新增的中英迁移文档与 wiki 迁移页完整、事实准确（不声称未发生的部署/发布/域名/签名产物），并从 README/wiki 导航可达。
5. Prettier 检查通过；相关 Vitest 测试通过；受影响的 E2E 测试（year review、complete backup 等，环境允许时）通过；类型检查/构建通过。
6. 不修改版本号、不泄露密钥、不添加 AI 署名；提交按逻辑拆分（如代码品牌+兼容、文档、wiki 脚本）且未经用户明确授权不 push、不发布 wiki、不改远端设置。

## 留给实施者的决定

- 迁移文档采用双文件还是单份双语；wiki 迁移页的具体标题。
- `og:image` 无正式域名时的具体可接受方案（相对路径/移除绝对域名）。
- `VITE_API_ORIGIN` 在桌面/发布构建中的具体安全回退实现。
- Cargo 包名是否仅为最小改动保持 `hrt-tracker`（不影响显示名与 identifier）。
- design 图片能否在当前环境重新生成；不能时明确说明。
