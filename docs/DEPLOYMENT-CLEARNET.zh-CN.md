# 部署公网明网服务（HTTPS）

[English](./DEPLOYMENT-CLEARNET.md) | 简体中文

本文介绍如何通过域名和 HTTPS 将 **Oyama's HRT Tracker** 暴露到公网（“明网”）。推荐架构是在 Linux VPS 上运行 Docker 部署并只监听回环地址，由 Caddy 或 nginx 在 80/443 端口终止 TLS；也支持 Cloudflare Tunnel 或 Cloudflare 代理。如果不想维护服务器，可参考 [wiki/Deployment-Cloudflare.md](../wiki/Deployment-Cloudflare.md) 中的 Cloudflare Workers 无服务器方案。

- 简明部署概览见 [DEPLOYMENT.zh-CN.md](./DEPLOYMENT.zh-CN.md)。
- 完整的 VPS 加固、原生 Node/systemd 部署与备份见 [DEPLOYMENT-VPS.zh-CN.md](./DEPLOYMENT-VPS.zh-CN.md)。
- Tor 与 I2P 镜像见 [DEPLOYMENT-TOR.zh-CN.md](./DEPLOYMENT-TOR.zh-CN.md) 与 [DEPLOYMENT-I2P.zh-CN.md](./DEPLOYMENT-I2P.zh-CN.md)。

## 目标架构

```text
公网客户端
   │  HTTPS :443（以及用于 ACME / 跳转的 :80）
   ▼
Caddy / nginx / Cloudflare Tunnel / Cloudflare 代理
   │  HTTP 127.0.0.1:8787
   ▼
Docker 容器：hrt-tracker（Worker API + 本地 D1/R2 + 网页应用）
```

- 公网只开放 `22`（SSH）、`80` 与 `443`；`8787` 只听回环地址。
- 反向代理按类型覆盖或追加客户端地址头，`.env` 中的 `TRUSTED_IP_SOURCE` 与这一层唯一可信代理匹配。
- TLS 在反向代理（Caddy/nginx）或 Cloudflare 边缘终止；不要用 `--mode lan` 直接暴露应用。
- `./install.sh` 会在写入 `.env`、准备 `./data` 或启动任何东西之前执行依赖预检（`scripts/Dependency-Detection.sh --docker`）。也可以单独运行 `./install.sh --check`。

## 环境要求

- 一台具有公网 IPv4 和/或 IPv6 地址的 Linux VPS 或主机（主机初始化与加固见 [DEPLOYMENT-VPS.zh-CN.md](./DEPLOYMENT-VPS.zh-CN.md)）。
- 您控制的域名或子域名，例如 `hrt.example.com`，其 A 和/或 AAAA 记录指向该主机。
- Git、Docker Engine 与 Docker Compose v2。本仓库脚本**不会**安装 Docker；Docker 路径不需要宿主机安装 Node.js。
- 使用 Caddy/nginx ACME 与 HTTPS 时需要允许入站 TCP `80`、`443`；如果使用 Cloudflare Tunnel，则只需出站连接。
- 长随机 `JWT_SECRET`（安装脚本会自动生成），可选的管理员账号与用于提醒的 VAPID 密钥。
- 准确的系统时间（NTP），确保 TLS 与 ACME 验证成功。

## 1. 将 DNS 指向主机

为所选定主机名创建 DNS 记录：

| 类型           | 名称              | 值                 |
| -------------- | ----------------- | ------------------ |
| `A`            | `hrt.example.com` | 您的 VPS IPv4 地址 |
| `AAAA`（可选） | `hrt.example.com` | 您的 VPS IPv6 地址 |

如果 DNS 服务商支持，先使用**仅 DNS**（不开启代理），让 Caddy 或 nginx 通过 HTTP-01 获得第一张 Let's Encrypt 证书；HTTPS 正常后再按需开启 Cloudflare 代理，见下文 Cloudflare 相关方案。

申请证书前检查解析是否生效：

```bash
dig +short A hrt.example.com
dig +short AAAA hrt.example.com
```

## 2. 配置主机防火墙

在 Ubuntu/Debian 上使用 UFW：

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status verbose
```

保持 SSH 在您配置的端口上。**不要**开放入站 `8787`。如果主机使用其他防火墙管理器（nftables、firewalld 或云服务商安全组），同样只允许 SSH、HTTP 与 HTTPS。

Docker 发布的端口可能绕过 UFW 规则。本部署通过只把应用发布到 `127.0.0.1:8787` 避免此问题；不要把 `HRT_BIND_HOST` 改成 `0.0.0.0`。部署后可用以下命令确认：

```bash
ss -lntp | grep 8787
```

应看到 `127.0.0.1:8787`，而不是 `0.0.0.0:8787` 或 `*:8787`。

## 3. 安装 Docker 并部署应用

请按 Docker 官方文档为您的发行版安装 Docker Engine 与 Compose v2 插件。Debian/Ubuntu 示例：

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl git
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg \
  -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] \
https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" |
  sudo tee /etc/apt/sources.list.d/docker.list >/dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io \
  docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker
docker --version
docker compose version
```

Debian 请把仓库路径 `linux/ubuntu` 换成 `linux/debian`；Fedora/RHEL 使用 Docker 官方 Fedora/RHEL 仓库。也可以使用发行版自带的 Docker 软件包，只要同时提供 Docker Engine 与 Compose v2。

克隆仓库并执行预检与安装：

```bash
git clone https://github.com/SmirnovaOyama/Oyama-s-HRT-Tracker.git
cd Oyama-s-HRT-Tracker

./install.sh --check
./install.sh --mode proxy --domain hrt.example.com --proxy caddy --yes
```

把 `hrt.example.com` 换成您的域名，并按实际反向代理选择 `--proxy caddy` 或 `--proxy nginx`。Cloudflare 使用 `--proxy cloudflare`（会设置 `TRUSTED_IP_SOURCE=cf`）；Tailscale 使用 `--proxy tailscale`。

代理模式下安装脚本会：

- 先运行只读 Docker 预检；缺少必需依赖时会在修改任何文件之前停止。
- 基于 `docker/env.example` 创建 `.env`，生成强随机 `JWT_SECRET`（权限 600），从不打印密钥。
- 为 uid 1000 准备 `./data`。
- 设置 `HRT_BIND_HOST=127.0.0.1`、`HRT_PORT=8787`、`PUBLIC_APP_ORIGIN=https://hrt.example.com` 与 `TRUSTED_IP_SOURCE`（Caddy/nginx/Tailscale 为 `x-forwarded-for`，Cloudflare 为 `cf`）。
- 启动 `docker compose -p oyama-hrt up -d --build` 并等待 `http://127.0.0.1:8787/api/transparency`。
- 打印反向代理起始配置片段，**不会**直接修改您的代理配置。

需要时可以检查生成的非敏感设置：

```bash
grep -E '^(PUBLIC_APP_ORIGIN|TRUSTED_IP_SOURCE|HRT_BIND_HOST|HRT_PORT)=' .env
docker compose -p oyama-hrt ps
```

不要提交 `.env`，也不要让其他用户读取它。

## 4. 配置 HTTPS 反向代理

### 方案 A：Caddy（推荐）

通过官方软件包或发行版的 `caddy` 软件包安装 Caddy，然后编辑 `/etc/caddy/Caddyfile`：

```caddyfile
hrt.example.com {
    @wrangler_admin path /cdn-cgi/*
    respond @wrangler_admin 404

    reverse_proxy 127.0.0.1:8787
}
```

`/cdn-cgi/*` 拦截是针对 Wrangler 本地管理路径的纵深防御；容器和原生服务本身也会关闭这些管理面。Caddy 会自动申请并续期 TLS 证书（需开放 80/443），用客户端地址覆盖 `X-Forwarded-For`，并让应用保持在回环地址。

校验并应用配置：

```bash
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl enable --now caddy
sudo systemctl reload caddy
sudo journalctl -u caddy -n 50 --no-pager
```

如果同一实例还运行 Tor 洋葱镜像，可以只在明网站点上公布洋葱地址：

```caddyfile
    header Onion-Location "http://<your-address>.onion"
```

不要在洋葱监听本身添加强制 HTTPS 跳转或 HSTS。

### 方案 B：nginx

请使用**已修补的 nginx**：`1.30.6+` 或 `1.31.7+`（2026 年 10 月安全版本）。通过发行版软件包安装 nginx 与 Certbot，例如：

```bash
sudo apt-get update
sudo apt-get install -y nginx certbot python3-certbot-nginx
nginx -v
```

先创建仅 HTTP 的站点以便签发证书，`/etc/nginx/sites-available/hrt-tracker`：

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name hrt.example.com;

    location /.well-known/acme-challenge/ {
        root /var/www/html;
    }

    location / {
        proxy_pass http://127.0.0.1:8787;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        # 覆盖而不是追加客户端自带的请求头：这是应用前面唯一可信的代理。
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

启用、校验并重载后申请证书，然后把站点替换为最终 HTTPS 配置：

```bash
sudo ln -s /etc/nginx/sites-available/hrt-tracker /etc/nginx/sites-enabled/hrt-tracker
sudo nginx -t && sudo systemctl reload nginx
sudo certbot certonly --webroot -w /var/www/html -d hrt.example.com
```

最终的 `/etc/nginx/sites-available/hrt-tracker`：

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name hrt.example.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    listen [::]:443 ssl;
    server_name hrt.example.com;

    ssl_certificate /etc/letsencrypt/live/hrt.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/hrt.example.com/privkey.pem;

    location /cdn-cgi/ {
        return 404;
    }

    location / {
        proxy_pass http://127.0.0.1:8787;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
sudo nginx -t
sudo systemctl reload nginx
```

确认 nginx 版本至少为 `1.30.6`（1.31 分支为 `1.31.7+`）。`.env` 保持 `TRUSTED_IP_SOURCE=x-forwarded-for`，并确保这一层 nginx 覆盖 `X-Forwarded-For`，不要透传客户端自带的值。

### 方案 C：Cloudflare Tunnel（无需开放入站 Web 端口）

Cloudflare Tunnel 可以让源站关闭 80/443 端口，同时由 Cloudflare 提供 HTTPS。按 Cloudflare 官方说明安装 `cloudflared`，登录并创建隧道，再配置将域名指向本机回环应用的 ingress 规则。配置示例：

```yaml
tunnel: <your-tunnel-id>
credentials-file: /etc/cloudflared/<your-tunnel-id>.json
ingress:
  - hostname: hrt.example.com
    service: http://127.0.0.1:8787
  - service: http_status:404
```

将其注册为服务运行（例如 `sudo cloudflared service install`），使用 Cloudflare 文档中的 `cloudflared tunnel route dns` 命令把域名路由到隧道，然后以代理模式设置应用：

```bash
./install.sh --mode proxy --domain hrt.example.com --proxy cloudflare --yes
```

在这种部署中：

- Cloudflare 在边缘终止 TLS 并设置 `CF-Connecting-IP`；安装脚本已经设置 `TRUSTED_IP_SOURCE=cf`。
- 应用保持在 `127.0.0.1:8787`，不要公开开放 8787。
- 如果 `cloudflared` 使用非默认端口或前面还有其他本地反向代理，保持本地跳在回环地址，并确认究竟是哪一层设置 `CF-Connecting-IP`。
- Cloudflare 注入脚本的功能（Web Analytics、JS challenge bootstrap）会与 Worker 的 `script-src 'self'` CSP 冲突。请为该主机名关闭这些功能或添加 nonce/hash；不要用 `'unsafe-inline'` 削弱 CSP。

### 方案 D：在源站前使用 Cloudflare 代理

如果希望在 VPS 的 Caddy/nginx 前开启 Cloudflare 橙云代理：

1. 将 DNS 记录指向 VPS 并开启 Cloudflare 代理。
2. 将 SSL/TLS 模式设为 **Full (strict)**，并在源站安装有效证书：可以在 Caddy/nginx 使用 Cloudflare Origin Certificate，或使用 Let's Encrypt 公网证书。
3. 将源站 443 限制为 Cloudflare 公布的 IP 段，或启用 Cloudflare Authenticated Origin Pulls，防止客户端绕过 Cloudflare 伪造 `CF-Connecting-IP`。
4. 运行 `./install.sh --mode proxy --domain hrt.example.com --proxy cloudflare --yes`，使 `TRUSTED_IP_SOURCE=cf`。
5. 保留 Caddy/nginx 的 `/cdn-cgi/*` 拦截，并把 `Host: hrt.example.com` 传给应用。

Cloudflare Workers 是另一种无源站 VPS 的部署模式，请参阅 [wiki/Deployment-Cloudflare.md](../wiki/Deployment-Cloudflare.md)。Cloudflare 无法代理 9443 端口的原始 TLS `hrt://` 监听；如需该协议，请使用直接暴露原始端口的 Docker/VPS 部署，或仅使用 HTTPS。

## 5. 验证公网服务

在本机和外部网络执行：

```bash
# 直接检查回环应用健康状态
curl -fsS http://127.0.0.1:8787/api/transparency

# 公网 HTTPS 端点
curl -fsS https://hrt.example.com/api/transparency

# HTTP 应由代理跳转或处理，而不是明文提供应用
curl -I http://hrt.example.com

# 确认应用端口只监听回环
ss -lntp | grep 8787
```

然后在浏览器中打开 `https://hrt.example.com` 并确认：

- 注册/登录正常；大规模公开前先用非管理员账号测试。
- 只有在浏览器于 HTTPS 下支持 WebAuthn 时才会提供通行密钥；密码 + TOTP 仍是降级方式。
- 如果启用提醒，站点通过 HTTPS 提供服务并配置了 Web Push 密钥；通知能否送达取决于浏览器与推送服务。
- 测试分享链接使用 `https://hrt.example.com/...`，而不是 `http://127.0.0.1:8787` 或其他主机名；否则检查 `PUBLIC_APP_ORIGIN` 和代理传递的 `Host`。
- 通过代理访问 `/cdn-cgi/` 路径返回 404。
- 公网只开放 22、80、443，8787 未暴露。

## 6. 配置与加固清单

编辑 `.env` 调整可选项后重建容器：

```bash
docker compose up -d --force-recreate
```

重要设置：

| 设置                               | 建议                                                                                                                                              |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `JWT_SECRET`                       | 由安装脚本生成；保密并备份。更换会让所有会话失效。                                                                                                |
| `ADMIN_USERNAME`、`ADMIN_PASSWORD` | 可选内置管理员；两者同时设置或同时留空，使用唯一强密码。                                                                                          |
| `PUBLIC_APP_ORIGIN`                | 代理改写 `Host` 时用于分享链接与通行密钥来源，填 `https://hrt.example.com`。                                                                      |
| `TRUSTED_IP_SOURCE`                | 与前面唯一可信层匹配：Caddy/nginx 后为 `x-forwarded-for`，Cloudflare 后为 `cf`；没有可信代理设置请求头时才用 `none`。                             |
| `ENVIRONMENT`                      | 公网实例不要设为 `development`。                                                                                                                  |
| `HRT_BIND_HOST`、`HRT_PORT`        | 保持 `127.0.0.1`；仅在 8787 被占用时改其他回环端口。                                                                                              |
| `REMINDERS_ENABLED`                | 可选；需要 HTTPS，首次启动会在 `data/reminders/` 生成 VAPID 密钥，应与 `./data` 一起备份。                                                        |
| `HRT_RAW_ENABLED`                  | 可选原始 TLS `hrt://` 监听；见 [wiki/Deployment-Docker.md](../wiki/Deployment-Docker.md#optional-hrt-transport)。不要通过网页反向代理暴露其端口。 |

额外加固：

- 限制 `.env` 与 `./data` 权限和属主（运维人员与 uid 1000）；绝不提交到仓库。
- 启用 SSH 密钥登录，禁用密码/root SSH 登录，可考虑 `fail2ban` 或云服务商防火墙。
- 为系统和反向代理启用自动安全更新；及时修补 nginx（2026 年安全公告影响旧版本）。
- 在代理层增加连接数/请求限制。Docker 本地运行时对限流绑定的执行可能弱于 Cloudflare，代理层限制很有价值。
- 不要在 CSP 中加入 `'unsafe-inline'`；应解决 Cloudflare 脚本注入问题。
- HTTPS 稳定后可考虑在反向代理启用 HSTS（`Strict-Transport-Security: max-age=31536000`）；不要在洋葱/I2P 监听上下发 HSTS。
- 保持 Docker 与仓库代码更新；固定使用发布标签，不要盲目跟踪未测试的 `main` 提交。

## 7. 备份、升级与回滚

备份前先停止应用以保证数据一致：

```bash
# 先停止容器；保持 .env 与 data 私有
docker compose -p oyama-hrt down
sudo tar -C /path/to/Oyama-s-HRT-Tracker -czf \
  /var/backups/hrt-tracker-$(date +%F).tar.gz .env data
docker compose -p oyama-hrt up -d
```

备份应加密并异地保存。即使健康数据载荷已加密，备份中仍包含账号元数据、会话、加密云备份/分享、头像，以及可能的 VAPID/escrow 密钥。

使用发布标签升级：

```bash
# 1. 先按上文备份。
# 2. 拉取并检出目标标签。
git fetch --tags
git checkout <release-tag>

# 3. 以相同代理模式重新运行预检与幂等安装脚本。
./install.sh --mode proxy --domain hrt.example.com --proxy caddy --yes

# 4. 验证。
docker compose -p oyama-hrt ps
curl -fsS https://hrt.example.com/api/transparency
```

安装脚本会保留现有的 `.env`/`JWT_SECRET` 和 `./data`；容器启动时自动执行迁移。如果迁移失败，请停止容器，恢复之前的备份和标签再排查；不要为了“重新开始”删除 `./data`。

## 故障排查

| 现象                                | 检查项                                                                                                                                                             |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Caddy/nginx 无法申请证书            | DNS A/AAAA 指向本机，云服务商与主机防火墙都开放 80/443，没有其他 Web 服务占用 80/443，HTTP-01 验证时 DNS 未开启代理（除非使用支持代理的验证方式）。                |
| 502 Bad Gateway                     | 应用容器不健康或未监听配置的回环端口。检查 `docker compose -p oyama-hrt ps`、`docker compose -p oyama-hrt logs` 与 `curl http://127.0.0.1:8787/api/transparency`。 |
| 登录返回 503                        | Worker 缺少 `JWT_SECRET` 或拒绝了该值。恢复 `.env` 中强随机密钥并重建容器，避免已知弱词。                                                                          |
| 分享链接主机名错误                  | 设置 `PUBLIC_APP_ORIGIN=https://hrt.example.com`，并确保代理传递 `Host: hrt.example.com`（或应用的来源处理正确）。修改 `.env` 后重建容器。                         |
| 公网域名上通行密钥失败              | 确认 HTTPS 证书有效、`PUBLIC_APP_ORIGIN` 与浏览器来源一致、代理传递预期 Host，且客户端支持 WebAuthn；密码 + TOTP 应仍可用。                                        |
| 所有访客共享同一个限流桶            | `TRUSTED_IP_SOURCE` 仍为 `none` 或代理未设置请求头。单一 Caddy/nginx 覆盖请求头后用 `x-forwarded-for`，Cloudflare 后用 `cf`；绝不能在没有对应代理时信任请求头。    |
| 限流容易被绕过                      | 客户端自带的 `X-Forwarded-For` 或 `CF-Connecting-IP` 被透传。让 Caddy/nginx 覆盖请求头，或限制源站仅接受 Cloudflare/Tunnel。                                       |
| Cloudflare 注入脚本导致页面加载失败 | 为该主机名关闭 Web Analytics/JS challenge 注入，或添加 nonce/hash；保留 `script-src 'self'`。                                                                      |
| 8787 出现在 `0.0.0.0`               | `.env` 中 `HRT_BIND_HOST=0.0.0.0` 或使用了 `--mode lan`。切回 proxy/loopback 模式并重启，绝不直接暴露。                                                            |
| 容器启动即退出                      | 查看 `docker compose logs`；常见原因包括 `JWT_SECRET` 无效、缺少 `.env`、`./data` 对 uid 1000 不可写或端口冲突。                                                   |

## 相关文档

- [DEPLOYMENT.zh-CN.md](./DEPLOYMENT.zh-CN.md) — 简明部署指南
- [DEPLOYMENT-VPS.zh-CN.md](./DEPLOYMENT-VPS.zh-CN.md) — VPS 初始化、原生 Node/systemd 方案与运维
- [DEPLOYMENT-TOR.zh-CN.md](./DEPLOYMENT-TOR.zh-CN.md) — Tor 洋葱镜像
- [DEPLOYMENT-I2P.zh-CN.md](./DEPLOYMENT-I2P.zh-CN.md) — I2P 镜像
- [wiki/Deployment-Docker.md](../wiki/Deployment-Docker.md) — Docker 设置、日志、备份、原始 `hrt://` 与托管
- [wiki/Deployment-Cloudflare.md](../wiki/Deployment-Cloudflare.md) — Cloudflare Workers 部署
- [wiki/Security.md](../wiki/Security.md) — 安全清单与漏洞报告
