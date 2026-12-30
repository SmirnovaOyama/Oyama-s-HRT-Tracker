# 使用 Tor 部署洋葱（onion）镜像

[English](./DEPLOYMENT-TOR.md) | 简体中文

本文介绍如何将 **Oyama's HRT Tracker** 发布为 Tor v3 洋葱服务（`.onion`）。应用仍只监听本机回环地址 `127.0.0.1:8787`，由 Tor 守护进程通过 `.onion` 地址对外提供访问。仅使用洋葱服务时，不需要公网 IP、域名、开放入站防火墙端口或 TLS 证书。

通用部署概览见 [DEPLOYMENT.zh-CN.md](./DEPLOYMENT.zh-CN.md)。如果还要同时提供公网 HTTPS 访问，请参阅 [DEPLOYMENT-CLEARNET.zh-CN.md](./DEPLOYMENT-CLEARNET.zh-CN.md) 与 [DEPLOYMENT-VPS.zh-CN.md](./DEPLOYMENT-VPS.zh-CN.md)。

## 工作原理

```text
Tor Browser ──► Tor 网络 ──► Tor 守护进程 (HiddenServicePort) ──► 127.0.0.1:8787（Docker 应用）
```

- 应用本身仍是同一套 Worker API 与网页界面；账号、会话、加密云备份、分享链接和头像功能都正常工作。
- Tor 只提供网络传输路径，应用**看不到**每个访客的 IP 地址，因此保持 `TRUSTED_IP_SOURCE=none`；按 IP 的限流会合并为同一个共享桶。
- 在 Tor 电路内部，洋葱镜像是普通 HTTP。不要在洋葱源站上强制跳转 HTTPS，也不要下发 HSTS。
- 不要把 `8787` 端口直接暴露到公网；Tor 守护进程通过回环地址访问它。

## 环境要求

- 一台运行 `systemd` 且能出站访问 Tor 网络的 Linux 主机。家庭服务器、VPS 或常开的小主机都可以。
- 推荐 Docker 方式：Git、Docker Engine 与 Docker Compose v2 插件。宿主机不需要 Node.js。
- `tor` 软件包，或一个能够访问本机回环应用端口的现有 Tor 守护进程。
- 客户端需要 Tor Browser（或任何配置了 Tor SOCKS 代理的客户端）。

部署或修改文件前，先运行只读依赖预检：

```bash
./install.sh --check
```

`./install.sh --check` 会运行 `scripts/Dependency-Detection.sh --docker`，不会安装软件包、写入文件或使用 `sudo`。正常执行 `./install.sh` 时也会在写入 `.env`、准备 `./data` 或启动容器之前执行同样的预检。

## 1. 在本机回环地址启动应用

```bash
git clone https://github.com/SmirnovaOyama/Oyama-s-HRT-Tracker.git
cd Oyama-s-HRT-Tracker

./install.sh --check
./install.sh --mode loopback --yes

curl -fsS http://127.0.0.1:8787/api/transparency
```

`--mode loopback` 是默认模式：只发布 `127.0.0.1:8787`，创建包含随机 `JWT_SECRET` 的 `.env`（权限 600），并为 uid 1000 准备 `./data`。等待 `/api/transparency` 返回 JSON 后再继续。

如果使用 VPS 原生 Node 服务，请按 [DEPLOYMENT-VPS.zh-CN.md](./DEPLOYMENT-VPS.zh-CN.md) 部署，并让其 systemd 服务继续监听 `127.0.0.1:8787`。下面的 Tor 配置对两种应用运行方式都适用。

## 2. 配置 Tor 隐藏服务

### Debian / Ubuntu

```bash
sudo apt-get update
sudo apt-get install -y tor
```

Debian 软件包以 `debian-tor` 用户运行 Tor。按 Tor 期望的所有者和权限创建隐藏服务目录：

```bash
sudo install -d -m 700 -o debian-tor -g debian-tor /var/lib/tor/hrt-tracker
```

### Fedora / Arch

```bash
# Fedora
sudo dnf install -y tor

# Arch
sudo pacman -S tor
```

这些发行版通常以 `tor` 用户运行服务，请改用该所有者创建目录：

```bash
sudo install -d -m 700 -o tor -g tor /var/lib/tor/hrt-tracker
```

如果您的软件包使用其他用户，请用 `systemctl cat tor` 或 `ps -o user= -C tor` 确认后调整。

### 将隐藏服务写入 `torrc`

在 `/etc/tor/torrc` 中添加：

```text
HiddenServiceDir /var/lib/tor/hrt-tracker/
HiddenServicePort 80 127.0.0.1:8787
HiddenServiceVersion 3
```

- `HiddenServicePort 80 127.0.0.1:8787` 把洋葱服务的 `80` 端口映射到应用的本地回环端口 `8787`。
- 如果通过 `./install.sh --port 18787` 改过应用端口，请把这里的目标改为 `127.0.0.1:18787`。
- 启用并重启 Tor：

```bash
sudo systemctl enable --now tor
sudo systemctl restart tor
sudo systemctl status tor --no-pager
```

等待几秒钟后读取生成的 v3 地址：

```bash
sudo cat /var/lib/tor/hrt-tracker/hostname
```

输出是一个 56 个字符的 `.onion` 主机名。请妥善保护 `/var/lib/tor/hrt-tracker/` 目录，其中包含服务的私钥；复制该目录的人可以冒充您的洋葱地址。

### 通过 Tor 本地测试

如果系统 Tor 守护进程在 `127.0.0.1:9050` 提供 SOCKS 监听，可以在不打开浏览器的情况下测试：

```bash
curl --socks5-hostname 127.0.0.1:9050 \
  http://<your-address>.onion/api/transparency
```

首次启动后，洋葱服务可能需要 30–60 秒才可访问。在 Tor Browser 中直接打开 `http://<your-address>.onion`。不要为了 Tor 访问而在防火墙开放或端口转发 `8787`。

## 3. 设置洋葱来源并检查安全设置

仅面向洋葱服务的独立实例，请在 `.env` 中把公开来源设为洋葱 HTTP 源，并关闭 IP 来源识别：

```dotenv
PUBLIC_APP_ORIGIN=http://<your-address>.onion
TRUSTED_IP_SOURCE=none
```

必须使用 `http://`（不是 `https://`），且不要带路径。应用修改：

```bash
docker compose up -d --force-recreate
```

`docker compose restart` 不会重新加载 `.env`；请使用 `--force-recreate`，或重新运行 `./install.sh --mode loopback --yes`。保持 `.env` 权限为 600。

这些设置的原因：

- **不要强制 HTTPS。** `.onion` 源在 Tor 电路内使用普通 HTTP；跳转到 `https://` 或 `upgrade-insecure-requests` 策略会破坏镜像。应用启动不依赖 HTTPS；当 `crypto.subtle` 不可用时会自动回退，WebAuthn 不可用时仍可使用密码 + TOTP。
- **分享链接保持在洋葱地址上。** 当主机名以 `.onion` 结尾时，`shareOriginFor` 会返回请求本身的来源，因此在洋葱地址上创建的分享链接会保留 `.onion`，即使同一实例的 `PUBLIC_APP_ORIGIN` 指向明网域名。部署后请创建一个测试分享并确认链接以 `http://<your-address>.onion/` 开头。
- **通行密钥、Service Worker 与安装提示不是必需的。** Tor Browser 或普通 HTTP 洋葱源可能不支持 WebAuthn、Service Worker 或 PWA 安装。密码 + TOTP 是受支持的降级方式，请勿禁用密码登录。
- **用药提醒。** Web Push 需要访问浏览器推送服务，不能保证在纯洋葱实例上可用。除非已针对自己的威胁模型和客户端做过测试，否则请保持 `REMINDERS_ENABLED` 关闭；核心记录、备份和分享功能不依赖它。
- **加密声明。** 加密备份与分享载荷仍保持 AES-256-GCM 机密性，但 Tor 传输仍是经典 ECC，不应描述为后量子加密；见 [`docs/hrt-protocol/PQ_MIGRATION.md`](./hrt-protocol/PQ_MIGRATION.md#tor-and-i2p)。

## 4. 明网 + 洋葱同时部署

同一个应用实例可以同时服务明网 HTTPS 域名和洋葱镜像，但需要特别注意客户端地址请求头。

如果明网部署设置了 `TRUSTED_IP_SOURCE=x-forwarded-for`，**不要**把 `HiddenServicePort` 直接指向 `127.0.0.1:8787`。洋葱访客可以自行发送任意 `X-Forwarded-For` 请求头，而应用会信任它，从而让访客随意选择新的限流桶。请采用以下任一安全方案：

1. **独立的洋葱实例（最简单）。** 使用单独的代码检出/Compose 项目和独立的 `.env`、`./data` 与回环端口，设置 `TRUSTED_IP_SOURCE=none` 和 `PUBLIC_APP_ORIGIN=http://<your-address>.onion`，然后把 Tor 指向该端口。明网实例保持独立。
2. **覆盖请求头的本地回环代理。** 在 Tor 与应用之间放一个本地反向代理，由代理在转发前覆盖客户端地址请求头。例如用 Caddy 监听 `127.0.0.1:8080`：

   ```caddyfile
   http://127.0.0.1:8080 {
       reverse_proxy 127.0.0.1:8787
   }
   ```

   然后在 `torrc` 中使用 `HiddenServicePort 80 127.0.0.1:8080` 并重载 Tor。Caddy 会把客户端自带的 `X-Forwarded-For` 替换为自己的回环对端地址（`127.0.0.1`），并原样传递 `.onion` 的 `Host` 请求头，因此洋葱分享链接仍保留 `.onion` 来源。所有洋葱访客会共享 `127.0.0.1` 限流桶——在没有逐客户端地址的情况下这是不可避免的，但访客无法再伪造它。

明网侧的 `PUBLIC_APP_ORIGIN` 保持明网 HTTPS 来源。可以在明网反向代理上通过 `Onion-Location` 响应头公布洋葱镜像：

```caddyfile
header Onion-Location "http://<your-address>.onion"
```

只在明网 HTTPS 站点上添加 `Onion-Location`；切勿在洋葱监听上添加 HSTS 或 HTTP 到 HTTPS 跳转。

## 5. 防火墙、备份与升级

- **防火墙：** 纯洋葱主机不需要开放入站 `80`、`443` 或 `8787`。只需允许 Tor 与 Docker 所需的出站连接。保持 `8787` 仅在回环地址，用 `ss -lntp | grep 8787` 确认。
- **备份洋葱身份：** 在停止服务的情况下，将 `/var/lib/tor/hrt-tracker/`（私钥与主机名）和 `./data`、`.env` 一起备份。如果隐藏服务目录丢失，`.onion` 地址会改变，旧链接将失效。备份应加密保存且仅运维人员可读。
- **备份应用数据：** 先停止服务栈，再归档 `./data` 与 `.env`（或 VPS 原生数据目录与 `.dev.vars`）。参见 [DEPLOYMENT-VPS.zh-CN.md](./DEPLOYMENT-VPS.zh-CN.md)。
- **升级应用：** 固定到发布标签，先备份，检出目标标签后运行 `./install.sh --mode loopback --yes`（或 `docker compose up -d --build`）。容器启动时会自动迁移数据库并保留 `./data`；Tor 隐藏服务密钥不受影响。
- **升级 Tor：** 跟随发行版安全更新，升级后重启 `tor`。保持隐藏服务目录权限为 `700`，属主为 Tor 服务用户。
- **不要暴露控制端口：** 如果运行 Tor 控制端口或其他管理监听，请保持在回环地址或启用认证，绝不能暴露到公网。

## 故障排查

| 现象                               | 检查项                                                                                                                                     |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 找不到 `hostname` 文件             | Tor 启动失败；运行 `sudo journalctl -u tor -e`，检查 `HiddenServiceDir` 路径、属主和权限（`700`）。                                        |
| Tor Browser 中洋葱地址超时         | 确认 Tor 正在运行，等待 30–60 秒，检查 `curl -fsS http://127.0.0.1:8787/api/transparency`，并确认 `HiddenServicePort` 指向正确的回环端口。 |
| 浏览器提示证书或 HTTPS 错误        | 请使用 `http://<address>.onion` 而不是 `https://`；不要在洋葱站点添加 HTTPS 跳转或 HSTS。                                                  |
| 分享链接指向明网                   | 检查到达应用的请求是否带有 `.onion` 的 `Host` 请求头；独立洋葱实例请设置 `PUBLIC_APP_ORIGIN=http://<address>.onion` 并重建容器。           |
| 只能用密码登录，无法使用通行密钥   | 在不支持 WebAuthn 的客户端上属于正常现象；密码 + TOTP 是降级方案，请勿禁用。                                                               |
| 登录失败或所有用户一起触发限流     | 纯洋葱实例的 `TRUSTED_IP_SOURCE` 应为 `none`。Tor 不提供逐客户端 IP，因此限流是共享的。                                                    |
| 洋葱可用但明网看到的客户端 IP 不对 | 明网代理保留 `TRUSTED_IP_SOURCE`（`x-forwarded-for` 或 `cf`），并按上文为 Tor 配置覆盖请求头的本地代理。                                   |

## 相关文档

- [DEPLOYMENT.zh-CN.md](./DEPLOYMENT.zh-CN.md) — 部署概览与 Docker 快速开始
- [DEPLOYMENT-CLEARNET.zh-CN.md](./DEPLOYMENT-CLEARNET.zh-CN.md) — 公网 HTTPS 部署
- [DEPLOYMENT-VPS.zh-CN.md](./DEPLOYMENT-VPS.zh-CN.md) — VPS 与原生 Node 运维详解
- [DEPLOYMENT-I2P.zh-CN.md](./DEPLOYMENT-I2P.zh-CN.md) — I2P 镜像
- [wiki/Deployment-Docker.md](../wiki/Deployment-Docker.md) — Docker 设置、备份与原始 `hrt://`
- [wiki/Security.md](../wiki/Security.md) — 安全加固清单
- [`docs/hrt-protocol/PQ_MIGRATION.md`](./hrt-protocol/PQ_MIGRATION.md#tor-and-i2p) — Tor/I2P 兼容性与非声明边界
