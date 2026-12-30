<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./images/hero-dark.png" />
    <img src="./images/hero-light.png" alt="手机上的 Oyama's HRT Tracker：当前估算的雌二醇浓度、今天的剂量和浓度曲线，旁边是一个月的雌二醇曲线" />
  </picture>
</p>

<p align="center">
  <a href="../README.md">English</a>
  &nbsp;&nbsp;&nbsp;
  <b>简体中文</b>
</p>

<p align="center">
  记录 HRT 用药，并查看相应的激素水平估算。注重隐私、开放源代码、免费使用。
</p>

<p align="center">
  <a href="https://hrt.mahiro.uk"><b>下载您的数据</b></a>
  &nbsp;&nbsp;&nbsp;
  <a href="https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/releases/latest"><b>macOS 与 Windows 桌面版</b></a>
  &nbsp;&nbsp;&nbsp;
  <a href="#支持项目"><b>支持本项目</b></a>
</p>

> [!IMPORTANT]
> 托管网站 [hrt.mahiro.uk](https://hrt.mahiro.uk) 已停止服务，仅提供数据下载。

# 快速开始

- **用 Docker 部署：** 在仓库根目录运行 `./install.sh --check`（只读依赖预检），然后运行 `./install.sh`。详见 [docs/DEPLOYMENT.zh-CN.md](./DEPLOYMENT.zh-CN.md) 或 [English](./DEPLOYMENT.md)。
- **公网或匿名网络对外部署：** 中英文详细指南涵盖[明网 HTTPS 服务](./DEPLOYMENT-CLEARNET.zh-CN.md)（[English](./DEPLOYMENT-CLEARNET.md)）、[VPS 部署](./DEPLOYMENT-VPS.zh-CN.md)（[English](./DEPLOYMENT-VPS.md)）、[Tor 洋葱服务](./DEPLOYMENT-TOR.zh-CN.md)（[English](./DEPLOYMENT-TOR.md)）和 [I2P](./DEPLOYMENT-I2P.zh-CN.md)（[English](./DEPLOYMENT-I2P.md)）。
- **macOS 个人打包 DMG：** 在 Mac 上运行 `./package-macos.sh --check`，然后运行 `./package-macos.sh`（会先检查 Xcode CLT、Node、Rust 与 Rust 目标）。macOS、Windows MSI/EXE、Linux AppImage/deb/rpm 与 Android APK 的依赖与命令见 [docs/PACKAGING.zh-CN.md](./PACKAGING.zh-CN.md) 或 [English](./PACKAGING.md)。

# 目录

- [快速开始](#快速开始)
- [介绍](#介绍)
- [支持项目](#支持项目)
- [功能](#功能)
  - [有什么不同](#有什么不同)
  - [激素水平](#激素水平)
  - [用药与方案](#用药与方案)
  - [检查结果](#检查结果)
  - [药量库存](#药量库存)
  - [备份与分享](#备份与分享)
  - [模型来源](#模型来源)
- [命令行工具](#命令行工具)
- [自行部署](#自行部署)
- [打包桌面客户端](#打包桌面客户端)
- [参与贡献](#参与贡献)
- [给 AI 开发者](#给-ai-开发者)
- [维护者](#维护者)
- [法律信息](#法律信息)

# 介绍

**Oyama's HRT Tracker**（HRT 记录工具）是一个注重隐私的工具，用于记录激素替代疗法用药，并模拟这些剂量带来的激素水平。它提供女性化模式（雌二醇，以及醋酸环丙孕酮）和男性化模式（睾酮），也可以记录其他辅助用药。

**可以在浏览器中使用，也可以安装为应用、在 macOS 与 Windows 上运行，或部署到您自己的服务器。**

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./images/gallery-dark.png" />
    <img src="./images/gallery-light.png" alt="应用的六个页面：概览、浓度曲线、方案试算、用药记录、检查结果和记录剂量" />
  </picture>
</p>

从左到右依次是：当前估算浓度的概览、一个月的雌二醇曲线、方案试算、用药记录、与模型对照的检查结果，以及记录新的剂量。截图使用的是示例数据，重新生成的方法见 [design/readme](../design/readme/README.md)。

> [!WARNING]
> **不构成医疗建议。** 本应用展示的是药代动力学模型的估算值，可能与您真实的激素水平相差很大，不能替代抽血检查或医生的判断。请勿仅凭本应用开始、停止或调整任何用药。

# 支持项目

本工具免费且将一直免费：没有订阅、没有付费功能、没有广告，捐赠也不会解锁或增加任何功能。如果您认为本工具有所帮助并愿意提供支持，可以进行捐赠。捐赠**完全自愿，绝不强制**。

资金用途：运行公开实例、维持域名，以及开发测试中的 AI 调用均会产生实际费用。如果长期资金不足，开发进度将会放缓。

- Monero：`86fnX9pg9VqD5SjJNDjbxKemf5wEvHz7mDojKztJyov8PVKCGVeC7QKijLQrb9QT7KabaXhXFn3HoPbDvWAk6dYrUBgB9p5`
- Bitcoin：`bc1qdgfj0rm0tguna4nk36lxmeq45h59hscusrthk2`

资金分配见 [DONATE.zh-CN.md](./DONATE.zh-CN.md)（40% 项目、30% @fantuanmtf、30% @SmirnovaOyama）。

# 功能

## 有什么不同

- **默认私密**：记录保存在您的浏览器中，仅在您开启云备份或创建分享链接时才会上传，而且两者都是端到端加密的。
- **开源**：全部代码以 MIT 许可公开，任何人均可查阅估算的计算方法。
- **免费**：没有订阅，没有付费功能，也没有广告。捐赠完全自愿，不会解锁任何功能；见 [DONATE.zh-CN.md](./DONATE.zh-CN.md)。
- **多语言**：简体中文、繁体中文、粤语、英语、日语、韩语、土耳其语、俄语和乌克兰语。

## 激素水平

- 查看随时间变化的估算浓度：雌二醇 pg/mL、醋酸环丙孕酮 ng/mL、总睾酮 ng/dL
- 雌二醇支持注射（苯甲酸酯、戊酸酯、环戊丙酸酯、庚酸酯，以及 Beta 阶段的十一酸酯）、口服、舌下、凝胶与贴片
- 睾酮支持注射（环戊丙酸酯、庚酸酯、十一酸酯）与凝胶
- 舌下给药时，可以选择含服时间（2 到 15 分钟）或自行填写
- 记录足够的检查结果后，曲线会在估算值周围显示典型误差带

## 用药与方案

- 登记您使用的药物与频率，概览页会显示今天待用的剂量，一键即可记录
- 可在“设置”的“常规设置”中自定义目标范围或将其关闭；概览、图表与预测会在本设备上依此显示
- 在用药方案页面开启用药提醒：浏览器会在您设定的时间通知，日历文件仍可使用
- 在方案试算中对比维持现状与计划中的调整
- 年度回顾：由用药与估算浓度长成的像素雪景动画，附总计、估算浓度与化验结果，可保存为在本设备上生成的图片
- 可将概览或年度回顾保存为图片，并在保存前通过实时预览选择图片显示的内容
- 也可以记录螺内酯、比卡鲁胺、醋酸甲羟孕酮、雷洛昔芬、亮丙瑞林与曲普瑞林；它们没有浓度模型，因此不会绘制曲线

## 检查结果

- 记录抽血检查结果，并在曲线上与估算值对照
- 用 EKF、OU-Kalman、MIPD、全贝叶斯或个人药代（每种给药途径各自的水平、清除和吸收速度，用 MCMC 采样）按您的情况校准雌二醇模型，也可以手动编辑参数
- 可按应用的设计版式导出 PDF 报告，开头汇总当前用药与最近检查结果，用药记录按月分组

## 药量库存

- 记录每种药物的存量
- 记录的用量会自动扣除，即将用尽时，概览页会提前提醒

## 备份与分享

- 使用端到端加密的云备份，或导出为文件
- 分享一个只读链接，包含用药记录与曲线；密钥仅存在于链接中，检查结果、体重和账户信息都不会包含在内
- 完整细节见[隐私说明](./PRIVACY.zh-CN.md)

## 模型来源

雌二醇的药代动力学模型基于 **@LaoZhong-Mihari** 在 **[HRT-Recorder-PKcomponent-Test](https://github.com/LaoZhong-Mihari/HRT-Recorder-PKcomponent-Test)** 仓库中提供的 `PKcore.swift` 与 `PKparameter.swift`，其中的三室模型、双相肌注库房动力学与舌下吸收分层均来自该仓库。

此后本项目对模型做了调整和扩展：为男性化模式加入了睾酮（注射用酯、凝胶与贴片），为醋酸环丙孕酮加入了单独的曲线，并新增了十一酸雌二醇注射；调整了凝胶与舌下给药的处理；还可以用您的检查结果校准雌二醇曲线。详情见 [Algorithm Explanation.md](./Algorithm%20Explanation.md)。

# 命令行工具

离线工具位于独立仓库 **[Oyama-s-HRT-Tracker-Tools](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker-Tools)**。其中的 [`hrt-tool`](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker-Tools/blob/main/tools/hrt-tool/README.md) 是面向同一份数据的预发布命令行客户端：

- 用 `status` 查看当前估算值、未来各时间点的预测浓度与最近的检查结果；
- 用 `add dose` 交互式记录一次用药；
- 用 `proxy socks5://…` 通过 Tor 或 I2P 连接，域名由代理解析；
- 保管库、会话和具名连接均加密存储。

命令行工具仍在实验阶段，网站不依赖它，也不会接触 OpenPGP 密钥或口令。构建方式与发布下载见 [Tools 仓库](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker-Tools)。

# 自行部署

本节记录 Docker 与 [Cloudflare](#cloudflare) 两种部署方式。简明部署指南见 [docs/DEPLOYMENT.zh-CN.md](./DEPLOYMENT.zh-CN.md)（[English](./DEPLOYMENT.md)），完整运维说明见 [wiki](../wiki/Deployment.md)。

## Docker

Docker 镜像会在本地运行完整应用，包括 Worker API、D1 数据库和兼容 R2 的头像存储。
数据直接保存在项目目录的 `./data` 中，容器重启不会丢失。镜像会在您的机器上从源码构建，
需要先安装 Git 和带 Compose 的 Docker。

最快的路径是使用仓库根目录的一键安装脚本；它会先检查环境，且不会安装 Docker 本身。

```bash
git clone https://github.com/SmirnovaOyama/Oyama-s-HRT-Tracker.git
cd Oyama-s-HRT-Tracker
./install.sh --check     # 只读预检（等同于 Dependency-Detection.sh --docker）
./install.sh             # 先检查环境，再询问：本机回环、公网域名或局域网
```

`./install.sh` 会转发到 `scripts/docker-install.sh`。在写入 `.env`、准备 `./data` 或启动容器之前，它会运行 `scripts/Dependency-Detection.sh --docker`，检查应用版本与发布标签、Docker、Compose、守护进程、`.env`、`./data` 与端口；Docker 路径不需要在宿主机上安装 Node.js。应用版本低于 1.5.2 时检查失败，不是发布标签的检出会收到警告。随后 `./install.sh` 会创建包含随机生成 `JWT_SECRET` 的 `.env`（权限 600）、为 uid 1000 准备 `./data`、启动 Compose 并等待 `/api/transparency`。它从不打印密钥。对于公网域名，它会将应用保留在回环地址，并打印 Caddy、nginx、Cloudflare 或 Tailscale 配置供您完成设置；它不会修改您的反向代理。使用 `--dry-run` 查看计划，`--yes --mode loopback` 可无人值守完成回环安装，或使用 `--mode lan --port 18787` 在可信局域网中不使用 TLS 运行。

如果更喜欢手动操作：

```bash
cp docker/env.example .env
# 将 .env 中的 JWT_SECRET 替换为下列命令的输出：
openssl rand -base64 48
mkdir -p ./data
sudo chown 1000:1000 ./data
docker compose up -d --build
```

然后访问 <http://localhost:8787>。端口只发布在 `127.0.0.1` 上，默认局域网内无法
访问。除非前端已有反向代理，或您确实需要，否则请保持这样，或在 `.env` 中刻意设置
`HRT_BIND_HOST=0.0.0.0`（或使用 `./install.sh --mode lan`）。局域网
模式没有 TLS，绝不要直接暴露到公网。

第一次构建需要几分钟。以后更新时，拉取新代码并重新构建即可，`./data` 中的数据会保留：

```bash
git pull
docker compose up -d --build
```

### 用药提醒

在 `.env` 中设置 `REMINDERS_ENABLED=1` 后，用药方案页面会提供提醒功能。容器会在 `./data` 中生成自己的推送
密钥，并联系每个已开启提醒的浏览器所用的推送服务（Google、Mozilla、Apple 或 Microsoft）。除 `localhost`
外，浏览器要求使用 https。存储内容见[隐私说明](./PRIVACY.zh-CN.md#用药提醒)。

### 关于 http 与 https

在其他设备上通过普通 http 访问（例如 `http://192.168.1.5:8787`）时，请在 `.env`
中设置 `HRT_BIND_HOST=0.0.0.0`，或运行 `./install.sh --mode lan --port 18787`，
或在前端配置反向代理。通过普通 http 访问时，备份、导出和分享链接依然是端到端加密的。
不过浏览器只在 https（或 `localhost`）下开放少数功能：安装为应用、离线打开应用外壳与
已经访问过的页面、通行密钥登录。需要这些功能时，可以在容器前面加一个 https 反向代理，例如
[Caddy](https://caddyserver.com/docs/quick-starts/reverse-proxy)
（`caddy reverse-proxy --from 您的域名 --to localhost:8787`）或
[Tailscale Serve](https://tailscale.com/kb/1312/serve)。

### 数据库结构

数据库结构只由 `migrations/` 目录定义。容器每次启动都会自动应用迁移；旧版镜像创建的
数据卷会先经过 `docker/reconcile.mjs` 对账，升级无需手动操作。

在 Cloudflare 上部署时，第一次部署包含 `0000` 迁移的版本之前，请先执行一次以下两个步骤：

```bash
npm run wrangler:migrate:reconcile
npm run wrangler:migrate:remote
```

Web 与 Docker 版本默认使用同源的 `/api` 请求。桌面版和其他使用自定义协议的版本，需要在构建时把
`VITE_API_ORIGIN` 设为对应的 Worker 或 API 地址；发布流程会自动填入官方托管的地址。

停止应用但保留数据：

```bash
docker compose down
```

不使用 Compose 时，可以直接用 Docker 构建并运行：

```bash
docker build -t hrt-tracker:local .
docker run -d --name hrt-tracker \
  -p 127.0.0.1:8787:8787 \
  --env-file .env \
  -v "$(pwd)/data:/data" \
  hrt-tracker:local
```

上面的映射只绑定本机回环地址。仅在确实需要向局域网开放时使用 `-p 8787:8787`，
并且切勿将端口直接暴露到公网：请在前端配置负责 TLS 的反向代理（或
Tor/I2P 守护进程）。

`ADMIN_USERNAME` 与 `ADMIN_PASSWORD` 是可选项；如需管理员账号，请同时设置。
容器使用 Wrangler 的本地 workerd 运行时以及本地持久化 D1/R2 资源，不会连接
Cloudflare 生产数据库或存储桶。

`TRUSTED_IP_SOURCE` 也是可选项。默认是 `none`，因为客户端可以自己设置
`CF-Connecting-IP` 或 `X-Forwarded-For`。仅当 Cloudflare 确实位于前端、并且
其边缘会覆盖 `CF-Connecting-IP` 时才设为 `cf`；仅当前端恰有一层可信反向代理、
并且它会追加客户端地址时才设为 `x-forwarded-for`。设为 `none` 时，每个接口共用
一个限额，而不是按地址分别限额。`scripts/docker-install.sh` 会按模式设置对应的值；如果
手动配置代理，应让代理覆盖相应的请求头，而不是原样传递客户端提供的值。

`PUBLIC_APP_ORIGIN`（例如 `https://hrt.example.com`）也是可选项。分享链接会用这个
地址；代理未传递浏览器的 `Host` 请求头时，通行密钥登录也接受该地址。

`.github/workflows/docker-publish.yml` 会在 PR 中验证构建，并在 `main`、版本标签或
手动运行时向 GitHub Container Registry 发布 `linux/amd64` 与 `linux/arm64` 镜像。
该镜像包目前是私有的，没有权限时无法拉取，请按上面的步骤从源码构建。

## Cloudflare

`wrangler.toml` 中填写的是维护者自己的数据库和存储桶，这些 ID 只在维护者的 Cloudflare
账号中有效，因此需要替换为您在自己账号中创建的资源。以下命令均在您克隆的仓库中运行。

1. **登录**

   ```bash
   npm install
   npx wrangler login
   ```

2. **创建数据库**

   ```bash
   npx wrangler d1 create hrt-tracker-prod
   ```

   将命令输出的 `database_id` 填入 `wrangler.toml` 的 `[[d1_databases]]` 中，替换原来的值。
   请保留 `hrt-tracker-prod` 这个名字，下面的 npm 脚本会用到它。

3. **创建头像存储桶**

   ```bash
   npx wrangler r2 bucket create hrt-tracker-avatars
   ```

   把 `[[r2_buckets]]` 中的 `bucket_name` 改成 `hrt-tracker-avatars`（或您设定的名称）。第一次创建
   存储桶之前，需要先在 Cloudflare 控制台中启用一次 R2。

4. **删除预览配置**

   删除 `wrangler.toml` 末尾所有 `[[previews.*]]` 开头的配置。它们指向维护者的预览数据库，
   只给 Workers Builds 的拉取请求预览使用。如果您也需要预览，可以再建一个数据库和存储桶，把它们的
   名称和 ID 填写在该处。

5. **创建数据表**

   ```bash
   npm run wrangler:migrate:remote
   ```

   以后拉取的更新如果在 `migrations/` 中新增了文件，请再次运行。

6. **部署**

   ```bash
   npm run build
   npx wrangler deploy
   ```

   Wrangler 会输出一个 `workers.dev` 地址。想使用自己的域名，可以在 Cloudflare 控制台的 Worker
   设置里的 Domains & Routes 添加。如果分享链接需要使用与访问地址不同的域名，可以设置变量
   `PUBLIC_APP_ORIGIN`（例如 `https://hrt.example.com`）。

7. **设置密钥**

   登录功能需要 `JWT_SECRET`，请在首次部署后立即设置。

   ```bash
   openssl rand -base64 48 | npx wrangler secret put JWT_SECRET
   # 可选的内置管理员账号，两项须同时设置或同时留空
   npx wrangler secret put ADMIN_USERNAME
   npx wrangler secret put ADMIN_PASSWORD
   ```

   为 Worker 设置 Web Push 密钥对后，应用才会提供用药提醒。密钥对只需生成一次，请妥善保留；更换后，各设备的
   提醒会停止，直到在该设备上再次打开应用。第一条命令会同时输出两个密钥，请只运行一次：每次运行都会生成新的
   一对，来自不同密钥对的两个密钥无法配合使用。

   ```bash
   npm run reminders:keys
   npx wrangler secret put VAPID_PUBLIC_KEY
   npx wrangler secret put VAPID_PRIVATE_KEY
   ```

如果希望每次推送都自动部署，先把上面对 `wrangler.toml` 的修改提交到您的分叉仓库，再在 Worker
设置的 Builds 里连接仓库，构建命令填 `npm run build`，部署命令填 `npx wrangler deploy`。

## 署名要求

如果您将该应用公开部署，请：

1. **保留原始算法的鸣谢信息**：在显眼位置添加指向 [HRT-Recorder-PKcomponent-Test](https://github.com/LaoZhong-Mihari/HRT-Recorder-PKcomponent-Test) 仓库的链接。

2. **遵守许可协议**：确保您遵循原始算法代码所适用的全部许可条款。

# 打包桌面客户端

桌面客户端是基于同一份网页构建的 [Tauri 2](https://tauri.app/) 外壳。各目标平台的完整依赖、命令、签名说明与故障排查见 [docs/PACKAGING.zh-CN.md](./PACKAGING.zh-CN.md)（[English](./PACKAGING.md)）。

- **macOS DMG：** 在 Mac 上运行 `./package-macos.sh --check`，然后运行 `./package-macos.sh --api-origin https://your.server`。脚本会在安装依赖或构建之前检查 macOS、Xcode Command Line Tools、Node.js 22.23.4+、Rust 与所需 Rust 目标。输出：`src-tauri/target/<target>/release/bundle/dmg/*.dmg`。加 `--universal` 可生成 Apple 芯片 + Intel 通用 DMG；不传 `--api-origin` 则为本地优先构建。
- **Windows MSI / NSIS `.exe`：** 在 Windows 上用 Visual Studio Build Tools（使用 C++ 的桌面开发，MSVC + Windows SDK）、WebView2 Runtime、Rust MSVC 与 Node.js 22 构建。`npm run tauri:build` 会在 `src-tauri/target/release/bundle/msi/` 生成 MSI；加 `-- --bundles nsis` 生成 `src-tauri/target/release/bundle/nsis/*.exe`。
- **Linux AppImage / deb / rpm：** 按打包指南安装 WebKitGTK 4.1 与对应发行版的构建工具（含 Debian/Ubuntu、Fedora、Arch 命令），然后运行 `npm run tauri:build -- --bundles appimage`（或 `appimage,deb,rpm`）。输出位于 `src-tauri/target/release/bundle/`。
- **Android APK：** 仓库尚未配置（没有 `src-tauri/gen/android`）。打包指南列出 JDK 17、Android SDK/NDK 与 Rust 目标步骤，以及 PWA 与 Trusted Web Activity 替代方案。
- **发布 CI：** `.github/workflows/release.yml` 在版本标签上构建 macOS 通用 DMG 与 Windows MSI。它要求仓库变量 `VITE_API_ORIGIN`，配置可选 `APPLE_*` Secrets 后会为 macOS 签名并公证；没有 Linux 或 Android 发布任务。

# 参与贡献

欢迎参与贡献，不具备编程经验同样可以提供帮助。本地运行、代码结构、新增翻译与发布新版本的方法见 [CONTRIBUTING.md](../.github/CONTRIBUTING.md)，请遵守[行为准则](../.github/CODE_OF_CONDUCT.md)。报告安全问题请参阅 [SECURITY.md](../.github/SECURITY.md)。

# 给 AI 开发者

如果您是正在本仓库中工作的 AI agent，请先阅读 [docs/AI-GUIDE.md](./AI-GUIDE.md)，再修改代码。这份文档说明了仓库结构与模块边界、数据与信任边界、CI 会运行的检查，以及修改模型、数据库、API 和部署脚本时必须遵守的规则。

这份指南使用英文，方便不同的 AI agent 与工具共用同一份规范；面向人的 README 与 [CONTRIBUTING.md](../.github/CONTRIBUTING.md) 仍保留中英双语。

# 维护者

<p align="center">
  <b>维护者</b>
  <br />
  everyone on this planet
  <br />
  The one cannot be defeated
  <br />
  <br />
  <b>原始模型</b>
  <br />
  <a href="https://github.com/LaoZhong-Mihari">@LaoZhong-Mihari</a>
  <br />
  <br />
  <b><a href="https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/graphs/contributors">贡献者</a></b>
  <br />
  <br />
  <a href="https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/graphs/contributors">
    <img src="https://contrib.rocks/image?repo=xunxunProjects/Oyama-s-HRT-Tracker" alt="贡献者" />
  </a>
</p>

如发现问题或有改进建议，欢迎[提交 issue](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/issues/new/choose)。

祝愿每一位使用者一切顺利，身体健康。

# 法律信息

**Oyama's HRT Tracker 仅供参考，不构成医疗建议。估算值来自模型，可能与您真实的激素水平相差很大。使用风险由您自行承担，任何治疗调整请先咨询医生。**

本项目遵守 MIT License，详见 [LICENSE](../LICENSE)。数据的处理方式见[隐私说明](./PRIVACY.zh-CN.md)。
