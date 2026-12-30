# 部署 I2P 镜像

[English](./DEPLOYMENT-I2P.md) | 简体中文

本文介绍如何通过 I2P HTTP 服务器隧道将 **Oyama's HRT Tracker** 发布到 I2P 网络。应用仍只监听本机回环地址 `127.0.0.1:8787`，由 I2P 路由器（i2pd 或 Java I2P）将其发布为一个 `.b32.i2p` 目的地，也可以选择注册 `.i2p` 主机名以便访问。仅使用 I2P 时，不需要公网 IP、开放入站防火墙端口、域名或 TLS 证书。

通用部署概览见 [DEPLOYMENT.zh-CN.md](./DEPLOYMENT.zh-CN.md)。如果还要同时提供公网 HTTPS 访问，请参阅 [DEPLOYMENT-CLEARNET.zh-CN.md](./DEPLOYMENT-CLEARNET.zh-CN.md) 与 [DEPLOYMENT-VPS.zh-CN.md](./DEPLOYMENT-VPS.zh-CN.md)。

## 工作原理

```text
I2P 浏览器 ──► I2P 网络 ──► I2P HTTP 服务器隧道 ──► 127.0.0.1:8787（Docker 应用）
```

- 应用仍是同一套 Worker API 与网页界面；账号、加密备份、分享链接和头像功能正常使用。
- I2P 隧道把 HTTP 请求转发到应用的本地回环监听端口。本地这一段保持普通 HTTP，不要把自签名 HTTPS 直接挡在应用前面。
- I2P 不会把每个访客的 IP 地址暴露给应用，因此保持 `TRUSTED_IP_SOURCE=none`；按 IP 的限流会合并为同一个共享桶。
- I2P 目的地通常写作 `<base32地址>.b32.i2p`。用户需要运行 I2P 路由器，并使用配置了该路由器 HTTP 代理的浏览器（i2pd 与 Java I2P 常见默认值为 `127.0.0.1:4444`）。较短的 `.i2p` 名称只有在读者地址簿中注册后才可用；`.b32.i2p` 地址始终可用。

## 环境要求

- 一台运行 `systemd`（或能保持 I2P 路由器长期运行）并能出站访问 I2P 网络的 Linux 主机。
- 推荐 Docker 方式：Git、Docker Engine 与 Docker Compose v2；宿主机不需要 Node.js。
- **i2pd**（轻量 C++ 路由器）或 **Java I2P** 任选其一。
- 客户端需要支持 I2P 的浏览器，并配置使用本机路由器的 HTTP 代理。

部署前先运行只读依赖预检：

```bash
./install.sh --check
```

`./install.sh --check` 会转发到 `scripts/Dependency-Detection.sh --docker`，不会安装软件包、写入文件或使用 `sudo`。正常的 `./install.sh` 也会在写入 `.env`、准备 `./data` 或启动容器之前运行同样检查。

## 1. 在本机回环地址启动应用

```bash
git clone https://github.com/SmirnovaOyama/Oyama-s-HRT-Tracker.git
cd Oyama-s-HRT-Tracker

./install.sh --check
./install.sh --mode loopback --yes

curl -fsS http://127.0.0.1:8787/api/transparency
```

`--mode loopback` 只发布 `127.0.0.1:8787`，创建包含随机 `JWT_SECRET` 的 `.env`（权限 600），并为 uid 1000 准备 `./data`。等待 `/api/transparency` 返回 JSON 后继续。

如果使用 [DEPLOYMENT-VPS.zh-CN.md](./DEPLOYMENT-VPS.zh-CN.md) 中的原生 Node 服务，请让其 systemd 服务继续监听 `127.0.0.1:8787`；下面的 I2P 隧道配置对两种应用运行方式都适用。

## 2. 创建服务器隧道

### 方案 A：i2pd

安装 i2pd：

```bash
# Debian / Ubuntu
sudo apt-get update
sudo apt-get install -y i2pd

# Fedora
sudo dnf install -y i2pd

# Arch
sudo pacman -S i2pd
```

编辑您的软件包实际读取的隧道配置文件。上游文档给出的系统级默认位置是 `/var/lib/i2pd/tunnels.conf`；部分发行版将其放在 `/etc/i2pd/` 下（或加载 `tunnels.d/*.conf`）。请检查 `/etc/i2pd/i2pd.conf` 中配置的 tunnels 文件或目录，以软件包实际读取的位置为准。

添加服务器隧道：

```ini
[hrt-tracker]
type = http
host = 127.0.0.1
port = 8787
keys = hrt-tracker.dat
```

启动或重启 i2pd 并查看日志：

```bash
sudo systemctl enable --now i2pd
sudo systemctl restart i2pd
sudo journalctl -u i2pd -n 50 --no-pager
```

首次启动时，i2pd 会生成目的地密钥（例如数据目录下的 `hrt-tracker.dat`，常见路径为 `/var/lib/i2pd/`）。打开 i2pd Web 控制台 `http://127.0.0.1:7070/`（应只绑定回环地址或加认证保护），在 **Tunnels** 中找到 `hrt-tracker` 隧道并复制其 `.b32.i2p` 地址。如果您的软件包为控制台设置了用户名/密码，请使用对应凭据，或按该软件包文档通过隧道/密钥工具读取地址。

设置上游 `Host` 请求头，使应用看到 `.i2p` 来源。在同一隧道配置中加入 `hostoverride`，并把值替换为您的实际 `.b32.i2p` 地址（不带端口）：

```ini
[hrt-tracker]
type = http
host = 127.0.0.1
port = 8787
keys = hrt-tracker.dat
hostoverride = <your-address>.b32.i2p
```

再次重启 i2pd：

```bash
sudo systemctl restart i2pd
```

为什么需要 `hostoverride`：默认情况下，i2pd 的 HTTP 隧道会根据本地 `host` 值（`127.0.0.1`）构造上游 `Host` 请求头。把它设为 `.b32.i2p` 地址后，应用才能识别 I2P 来源，使在 I2P 上创建的分享链接保留 `.i2p` 而不是回落到明网来源。部署后请创建一个测试分享并检查其 URL。

不要把 i2pd Web 控制台（`7070`）或代理端口暴露到公网；不需要远程管理时，保持只绑定 `127.0.0.1`。

### 方案 B：Java I2P

通过发行版软件包或官方安装器安装 Java I2P，启动路由器并打开路由器控制台（常见地址 `http://127.0.0.1:7657`）。不同版本的菜单名称可能略有差异。

1. 打开 **Hidden Services Manager**。
2. 新建一个 **HTTP Server** 隧道。
3. 目标主机填 `127.0.0.1`，目标端口填 `8787`。
4. 启用自动启动，保存并启动隧道。
5. 在隧道详情或路由器控制台中复制该隧道的 `.b32.i2p` 地址。

保持 Java I2P 控制台（`7657`）、HTTP 代理（`4444`）和 SOCKS 代理只监听回环地址或受保护；不要在 VPS 防火墙上转发这些端口。

## 3. 设置 I2P 来源并检查安全设置

仅面向 I2P 的独立实例，请在 `.env` 中把公开来源设为 I2P 地址：

```dotenv
PUBLIC_APP_ORIGIN=http://<your-address>.b32.i2p
TRUSTED_IP_SOURCE=none
```

必须使用 `http://`，不要带路径。应用修改：

```bash
docker compose up -d --force-recreate
```

`docker compose restart` 不会加载新的环境变量；请使用 `--force-recreate`（或重新运行 `./install.sh --mode loopback --yes`）。保持 `.env` 权限为 600。

重要说明：

- **不要强制 HTTPS。** I2P 镜像使用普通 HTTP 提供服务；跳转到 `https://`、下发 HSTS 或 `upgrade-insecure-requests` 都会破坏它。应用不依赖 HTTPS 启动，并在 `crypto.subtle` 或 WebAuthn 不可用时提供回退；密码 + TOTP 是必需的降级方式。
- **分享链接保留 I2P 来源。** 主机名以 `.i2p` 结尾时，`shareOriginFor` 会返回请求本身的来源。独立实例可通过 `PUBLIC_APP_ORIGIN` 确保链接指向 I2P 地址；合并部署时，必须让应用收到以 `.i2p` 结尾的 `Host` 请求头，上文 i2pd 的 `hostoverride` 即可实现。公开镜像前请先测试分享链接。
- **通行密钥、Service Worker 与 PWA 安装不是必需的。** I2P 浏览器或普通 HTTP 来源可能不支持 WebAuthn、Service Worker 或应用安装。请勿禁用密码登录。
- **用药提醒。** Web Push 需要访问外部浏览器推送服务，不能保证在纯 I2P 实例上可用。除非已测试客户端环境，否则保持 `REMINDERS_ENABLED` 关闭；核心记录、加密备份和分享链接不依赖它。
- **加密声明。** 备份与分享载荷仍保持 AES-256-GCM 机密性，但 I2P 传输仍是经典 ECC，不应描述为后量子加密；见 [`docs/hrt-protocol/PQ_MIGRATION.md`](./hrt-protocol/PQ_MIGRATION.md#tor-and-i2p)。

## 4. 明网 + I2P 同时部署

同一个应用实例可以同时服务明网 HTTPS 站点和 I2P 镜像，但不要让 I2P 访客伪造客户端地址请求头。

如果明网侧使用 `TRUSTED_IP_SOURCE=x-forwarded-for`（Caddy 或 nginx）或 `cf`（Cloudflare），而隧道直接转发到 `127.0.0.1:8787`，I2P 访客就可以发送任意 `X-Forwarded-For`（或 `CF-Connecting-IP`）值，应用可能信任该值。请采用以下任一安全设计：

1. **独立的 I2P 实例（最简单）。** 使用单独的代码检出/Compose 项目和独立的 `.env`、`./data` 与回环端口，设置 `TRUSTED_IP_SOURCE=none` 和 `PUBLIC_APP_ORIGIN=http://<your-address>.b32.i2p`，将 I2P 隧道指向该端口。
2. **覆盖请求头的本地回环代理。** 在 I2P 隧道与应用之间放一个本地反向代理，由它覆盖客户端地址头。例如用 Caddy 监听 `127.0.0.1:8080`：

   ```caddyfile
   http://127.0.0.1:8080 {
       reverse_proxy 127.0.0.1:8787
   }
   ```

   将 I2P 隧道的目标改到 `127.0.0.1:8080` 而不是 `8787`。Caddy 会把客户端自带的 `X-Forwarded-For` 替换为自己的回环对端地址，并默认原样传递请求中的 `Host` 请求头。如果您的 i2pd 配置会改写 `Host`，请把 `hostoverride` 设为 `.b32.i2p` 地址，或让代理显式转发该 Host，以确保分享链接仍能识别 `.i2p`。所有 I2P 访客将共享同一个限流桶——没有逐客户端地址时这是不可避免的——但他们不能再自行选择限流桶。

明网侧的 `PUBLIC_APP_ORIGIN` 保持明网来源。I2P 没有标准的 `Onion-Location` 等价机制；如果希望公布地址，可以在明网页面中链接 `.b32.i2p` 地址。

## 5. 防火墙、备份与升级

- **防火墙：** I2P 隧道不需要开放任何入站端口。只需允许 I2P 路由器与 Docker 的出站连接。保持 `127.0.0.1:8787`、I2P Web 控制台及 HTTP/SOCKS 代理不暴露到公网；用 `ss -lntp` 确认。
- **备份 I2P 目的地密钥：** 妥善备份并保护隧道密钥文件（例如 `hrt-tracker.dat`）。若丢失该文件，路由器会生成新的目的地，`.b32.i2p` 地址随之改变，旧链接和地址簿条目都将失效。停止应用后同时备份 `./data` 与 `.env`，参见 [DEPLOYMENT-VPS.zh-CN.md](./DEPLOYMENT-VPS.zh-CN.md)。
- **通过 I2P 代理测试：**

  ```bash
  curl --proxy http://127.0.0.1:4444 \
    http://<your-address>.b32.i2p/api/transparency
  ```

  首次启动后，隧道构建与 LeaseSet 发布可能需要数分钟。如果您的路由器 HTTP 代理端口不是 `4444`，请替换为实际端口。

- **升级应用：** 固定到发布标签，备份数据，检出目标标签后运行 `./install.sh --mode loopback --yes`（或 `docker compose up -d --build`）。启动时会执行数据库迁移，持久化数据与 I2P 隧道配置保持不变。
- **升级 I2P 路由器：** 跟随发行版安全更新，升级后重启 i2pd 或 Java I2P。如果修改隧道端口，请同时更新隧道配置和应用侧的 `HRT_PORT`。

## 故障排查

| 现象                           | 检查项                                                                                                                                                                                                   |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 看不到隧道或 `.b32.i2p` 地址   | 查看 `journalctl -u i2pd -e`（或 Java I2P 日志）；确认隧道配置文件位于软件包实际读取的目录，且路由器用户对密钥目录有写权限。                                                                             |
| I2P 浏览器中 `.b32.i2p` 超时   | 确认 I2P 路由器已完成启动并连接到对等节点；首次启动需等待数分钟构建隧道/LeaseSet；用 `curl -fsS http://127.0.0.1:8787/api/transparency` 测试应用并检查隧道目标端口。                                     |
| 浏览器提示 HTTPS/证书错误      | 请打开 `http://<address>.b32.i2p` 而不是 `https://`；不要添加 HTTPS 跳转或 HSTS。                                                                                                                        |
| 分享链接指向明网或 `127.0.0.1` | 应用看到了错误的 `Host` 请求头。独立实例设置 `PUBLIC_APP_ORIGIN=http://<address>.b32.i2p`；i2pd 设置 `hostoverride = <address>.b32.i2p`；本地代理则原样传递 `.b32.i2p` Host。修改后重建/重启并重新测试。 |
| 无法使用通行密钥               | WebAuthn 不可用时的正常现象；请使用密码 + TOTP。                                                                                                                                                         |
| 所有用户命中同一个限流         | I2P 不提供逐客户端 IP。纯 I2P 实例保持 `TRUSTED_IP_SOURCE=none`，并在路由器/代理层增加连接限制；没有可信覆盖代理时不要启用请求头来源。                                                                   |
| i2pd Web 控制台可从公网访问    | 将控制台绑定到 `127.0.0.1` 或加保护；在防火墙阻止 `7070`/`4444`/`7657`。                                                                                                                                 |

## 相关文档

- [DEPLOYMENT.zh-CN.md](./DEPLOYMENT.zh-CN.md) — 部署概览与 Docker 快速开始
- [DEPLOYMENT-CLEARNET.zh-CN.md](./DEPLOYMENT-CLEARNET.zh-CN.md) — 公网 HTTPS 部署
- [DEPLOYMENT-VPS.zh-CN.md](./DEPLOYMENT-VPS.zh-CN.md) — VPS 与原生 Node 运维详解
- [DEPLOYMENT-TOR.zh-CN.md](./DEPLOYMENT-TOR.zh-CN.md) — Tor 洋葱镜像
- [wiki/Deployment-Docker.md](../wiki/Deployment-Docker.md) — Docker 设置、备份与原始 `hrt://`
- [wiki/Security.md](../wiki/Security.md) — 安全加固清单
- [`docs/hrt-protocol/PQ_MIGRATION.md`](./hrt-protocol/PQ_MIGRATION.md#tor-and-i2p) — Tor/I2P 兼容性与非声明边界
