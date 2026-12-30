# 部署指南

本页是 **Oyama's HRT Tracker** 的简明当前部署指南，优先介绍推荐的 Docker 方式，再列出其他托管方式。完整运维说明（安全加固、VPS 原生服务、环境变量与反向代理示例）见 [`wiki/`](../wiki/Deployment.md) 下的 Wiki 页面。

[English](./DEPLOYMENT.md) | 简体中文

## 环境要求

- **Docker 路径：** Git、Docker Engine 与 Docker Compose v2 插件。脚本**不会**安装 Docker，宿主机也**不需要** Node.js。
- **Cloudflare 路径：** Node.js 22.23.4+、npm，以及您自己的已启用 D1 与 R2 的 Cloudflare 账号。
- **桌面客户端打包：** 见 [PACKAGING.zh-CN.md](./PACKAGING.zh-CN.md)。

## Docker 快速开始

在仓库根目录执行：

```bash
git clone https://github.com/SmirnovaOyama/Oyama-s-HRT-Tracker.git
cd Oyama-s-HRT-Tracker

./install.sh --check     # 只读依赖预检
./install.sh             # 询问：本机回环、公网域名或局域网
```

`./install.sh` 是仓库根目录入口，会转发到 `scripts/docker-install.sh`。在写入 `.env`、准备 `./data` 或启动容器**之前**，它会先运行只读检查脚本 `scripts/Dependency-Detection.sh --docker`，检查应用版本与发布标签、Docker Engine、Compose v2、Docker 守护进程、`.env`、`./data` 与目标端口。应用版本低于 1.5.2 会检查失败，不是发布标签的检出会给出警告；缺少必需依赖时会在修改任何文件之前停止。

常用形式：

```bash
./install.sh --check --json                  # 机器可读的预检结果
./install.sh --yes                           # 无人值守部署到本机回环
./install.sh --dry-run --yes                 # 只预览计划，不写文件、不启动容器
./install.sh --mode proxy --domain hrt.example.com --proxy caddy --yes
./install.sh --mode lan --port 18787 --yes   # 仅可信局域网，无 TLS
```

### 安装脚本会做什么

- 根据 `docker/env.example` 创建 `.env`，生成随机 `JWT_SECRET`（权限 600）；从不打印密钥，也不会自动更换已有的弱密钥。
- 为 uid 1000 准备 `./data`（容器在其中保存本地 D1 数据库与兼容 R2 的文件）。
- 按所选模式设置 `HRT_BIND_HOST`、`HRT_PORT`、`PUBLIC_APP_ORIGIN` 与 `TRUSTED_IP_SOURCE`。
- 启动 `docker compose -p oyama-hrt up -d --build`，并等待 `http://127.0.0.1:<端口>/api/transparency`。
- 若发现旧的 `hrt-tracker` 容器或其他挂载当前 `./data` 的容器仍在运行，会给出明确停止命令并退出，不会接管旧栈。请先停止旧栈并保留 `./data`。

### 访问模式

| 模式               | 默认地址                           | 说明                                                                                                             |
| ------------------ | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `loopback`（默认） | `http://127.0.0.1:8787`            | 仅本机可访问。                                                                                                   |
| `proxy`            | 回环地址 + 您已有的 HTTPS 反向代理 | 需要 `--domain` 与 `--proxy caddy\|nginx\|cloudflare\|tailscale`。脚本只打印代理配置片段，不会修改您的代理配置。 |
| `lan`              | `http://0.0.0.0:8787`              | 无 TLS；仅在可信局域网使用，切勿直接暴露到公网。                                                                 |

环境变量（`REMINDERS_ENABLED`、`ADMIN_USERNAME`、`TRUSTED_IP_SOURCE`、`hrt://`、F2F 托管等）、备份与升级说明见 [wiki/Deployment-Docker.md](../wiki/Deployment-Docker.md)。

## 手动 Docker 方式

如果希望自己运行 Compose：

```bash
cp docker/env.example .env
# 将 `openssl rand -base64 48` 的输出填入 .env 的 JWT_SECRET
mkdir -p ./data
sudo chown 1000:1000 ./data
docker compose up -d --build
```

然后打开 <http://localhost:8787>。Compose 默认绑定在 `127.0.0.1:8787`，除非前面有反向代理，否则请保持在回环地址。

以后更新时：

```bash
git pull
docker compose up -d --build
```

`./data` 中的数据会保留。停止应用但保留数据请运行 `docker compose down`。

## 公网与匿名网络部署指南

以下中英双语独立文档详细说明各种对外暴露方式：

- **明网（公网 HTTPS 域名）：** [DEPLOYMENT-CLEARNET.zh-CN.md](./DEPLOYMENT-CLEARNET.zh-CN.md)（[English](./DEPLOYMENT-CLEARNET.md)）——DNS、防火墙、Caddy/nginx/Cloudflare Tunnel、TLS、验证、备份与故障排查。
- **VPS 公网服务（详细）：** [DEPLOYMENT-VPS.zh-CN.md](./DEPLOYMENT-VPS.zh-CN.md)（[English](./DEPLOYMENT-VPS.md)）——VPS 初始化与 SSH 加固、Docker 部署、完整原生 Node/systemd 方案、原始 `hrt://` 与提醒定时器、备份、升级、监控与故障排查。
- **Tor 洋葱镜像：** [DEPLOYMENT-TOR.zh-CN.md](./DEPLOYMENT-TOR.zh-CN.md)（[English](./DEPLOYMENT-TOR.md)）——Tor 隐藏服务、`.onion` 来源设置、明网 + 洋葱合并部署的请求头安全、备份与升级。
- **I2P 镜像：** [DEPLOYMENT-I2P.zh-CN.md](./DEPLOYMENT-I2P.zh-CN.md)（[English](./DEPLOYMENT-I2P.md)）——i2pd 与 Java I2P 隧道、`.b32.i2p` 来源设置、Host 请求头处理、明网 + I2P 合并部署安全、备份与升级。

## 其他部署方式

- **Cloudflare Workers：** fork 仓库，替换 `wrangler.toml` 中的 D1/R2 资源 ID，创建资源、执行迁移、用 Wrangler 部署并设置密钥。见 [README](./README.zh-CN.md#cloudflare) 与 [wiki/Deployment-Cloudflare.md](../wiki/Deployment-Cloudflare.md)。
- **VPS 原生 Node 服务：** 需要 Node 22.23.4+、npm、systemd 与 Caddy/nginx。详见 [DEPLOYMENT-VPS.zh-CN.md](./DEPLOYMENT-VPS.zh-CN.md) 与 [wiki/Deployment-VPS.md](../wiki/Deployment-VPS.md)。
- **本地开发 / 仅回环个人实例：** 见 [wiki/Deployment-Local.md](../wiki/Deployment-Local.md) 与 [wiki/Local-Tool.md](../wiki/Local-Tool.md)。
- **桌面安装包：** macOS DMG、Windows MSI/NSIS EXE、Linux AppImage/deb/rpm 与 Android APK 的说明见 [PACKAGING.zh-CN.md](./PACKAGING.zh-CN.md)（个人 macOS 打包脚本：`./package-macos.sh`）。

## 安全提醒

- 公网部署必须通过终止 TLS 的反向代理提供 HTTPS。
- `TRUSTED_IP_SOURCE` 要与实际代理匹配（Cloudflare 后设 `cf`，单一可信代理后设 `x-forwarded-for`，否则保持 `none`）。
- 备份 `./data`（或 D1 + R2）时先停止服务。
- 使用长随机 `JWT_SECRET`；更换它会让所有已有会话失效。
- 暴露到公网前请阅读 [wiki/Security.md](../wiki/Security.md) 与 [wiki/Deployment.md](../wiki/Deployment.md)。
