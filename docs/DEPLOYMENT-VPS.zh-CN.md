# 在 VPS 上部署公网服务（详细指南）

[English](./DEPLOYMENT-VPS.md) | 简体中文

本文是使用 Linux VPS 运行 **Oyama's HRT Tracker** 公网服务的详细分步指南，涵盖服务器准备、推荐的 HTTPS Docker 部署、进阶的原生 Node/systemd 部署、防火墙与 TLS、日常运维、备份、升级和故障排查。

- 简明部署概览：[DEPLOYMENT.zh-CN.md](./DEPLOYMENT.zh-CN.md)
- 公网域名与反向代理参考：[DEPLOYMENT-CLEARNET.zh-CN.md](./DEPLOYMENT-CLEARNET.zh-CN.md)
- Tor / I2P 镜像：[DEPLOYMENT-TOR.zh-CN.md](./DEPLOYMENT-TOR.zh-CN.md)、[DEPLOYMENT-I2P.zh-CN.md](./DEPLOYMENT-I2P.zh-CN.md)

## 1. 选择部署方式

| 方式                            | 适合场景                                                 | 进程/数据                                                        | 原始 `hrt://` | 说明                                                                 |
| ------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------- | ------------- | -------------------------------------------------------------------- |
| **Docker Compose**（推荐）      | 大多数 VPS 运维者                                        | 容器内运行 `wrangler dev` 与本地 D1/R2，数据在 `./data`          | 可选          | 一键 `install.sh`，受支持的自托管路径                                |
| **原生 Node + systemd**（进阶） | 不使用 Docker、已有 systemd 运维体系或需要自定义进程管理 | `hrt` 用户运行 `npx wrangler dev`，数据在 `/var/lib/hrt-tracker` | 可选          | 需要手动升级与加固                                                   |
| **Cloudflare Workers**          | 不想维护服务器                                           | Cloudflare D1 + R2                                               | 不支持        | 见 [wiki/Deployment-Cloudflare.md](../wiki/Deployment-Cloudflare.md) |

两种 VPS 路径都把应用保持在 `127.0.0.1:8787`，并需要公网一侧由 Caddy 或 nginx 提供 TLS 反向代理。绝不要绑定 `0.0.0.0` 或向公网开放 `8787`。如果只需要 Tor/I2P 访问、不需要公网 IP，请使用对应的 Tor/I2P 指南。

## 2. 选择并准备 VPS

### 最低配置建议

- 1–2 vCPU，建议 2 GiB 内存。构建应用和 Docker 镜像较耗内存；只有 1 GiB 内存时请至少增加 2 GiB swap。
- 至少 10 GiB 可用磁盘。`./data` 保存本地 D1/R2 状态、上传头像、自动生成的密钥，升级还会累积旧镜像。
- Debian 12 或 Ubuntu 24.04 LTS（或其他受支持的当前发行版）。下文命令使用 Debian/Ubuntu 语法，Fedora/RHEL/Arch 请替换包名。
- 公网 IPv4，可选 IPv6；您控制的域名或子域名（例如 `hrt.example.com`）。
- 准确的系统时钟（`timedatectl`）。

### 初始登录与普通 sudo 用户

使用 SSH 密钥以 root 或云服务商默认用户登录。如果云服务商没有创建普通用户：

```bash
adduser deploy
usermod -aG sudo deploy
```

把您的 SSH 公钥写入 `/home/deploy/.ssh/authorized_keys`（属主 `deploy`，文件权限 `600`，`.ssh` 目录权限 `700`）。**先在另一个终端**用 `deploy` 身份测试登录成功，再关闭当前会话。

在 `/etc/ssh/sshd_config.d/99-hardening.conf` 中加固 SSH：

```sshconfig
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
```

检查并重载：

```bash
sudo sshd -t
sudo systemctl reload ssh
```

更新系统并安装基础工具：

```bash
sudo apt-get update
sudo apt-get upgrade -y
sudo apt-get install -y ca-certificates curl git openssl ufw
sudo timedatectl set-ntp true
```

可选：启用自动安全更新（`unattended-upgrades`）与 `fail2ban`，并确认云服务商控制台/密钥找回方式，避免锁死。

### 主机防火墙

只允许 SSH 与公网 Web 端口：

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status verbose
```

如果修改过 SSH 端口，请放行实际端口而不是 `22`。在 VPS 云服务商的安全组/外部防火墙中配置相同规则。除非之后确实只对选定客户端发布原始 `hrt://`，否则不要放行 `8787` 或 `9443`。

注意：Docker 发布的端口可能绕过 UFW。本指南通过只把应用发布到 `127.0.0.1:8787` 避免该问题，并在部署后用 `ss -lntp` 检查。绝不要设置 `HRT_BIND_HOST=0.0.0.0`。

### DNS

为 `hrt.example.com` 创建指向 VPS 的 `A` 记录（使用 IPv6 时再加 `AAAA`）。先使用“仅 DNS”，等待 Caddy/nginx 取得证书；之后如需开启 Cloudflare 代理，按 [DEPLOYMENT-CLEARNET.zh-CN.md](./DEPLOYMENT-CLEARNET.zh-CN.md) 中的 Cloudflare 方案处理。

## 3. Docker 部署（推荐）

### 3.1 安装 Docker Engine 与 Compose v2

本仓库脚本**不会**安装 Docker。请按 Docker 官方文档安装 Docker Engine 与 Compose v2 插件；Debian/Ubuntu 示例：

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

Debian 请把 `linux/ubuntu` 换为 `linux/debian`；Fedora/RHEL 使用 Docker 官方 Fedora/RHEL 仓库。继续之前确认 `docker` 与 `docker compose` 都可用。

### 3.2 克隆、预检与部署

```bash
git clone https://github.com/SmirnovaOyama/Oyama-s-HRT-Tracker.git
cd Oyama-s-HRT-Tracker

./install.sh --check
./install.sh --mode proxy --domain hrt.example.com --proxy caddy --yes
```

替换域名，并按准备配置的 TLS 代理选择 `--proxy caddy` 或 `--proxy nginx`。Cloudflare 使用 `--proxy cloudflare`，Tailscale 使用 `--proxy tailscale`（参见 [DEPLOYMENT-CLEARNET.zh-CN.md](./DEPLOYMENT-CLEARNET.zh-CN.md)）。

预检（`scripts/Dependency-Detection.sh --docker`）会检查 Docker、Compose v2、守护进程、应用版本/发布标签警告、`.env`、`./data` 与端口。它是只读的，并在 `./install.sh` 写入文件或启动容器之前再次执行；必需检查失败会在修改任何文件前停止。

代理模式安装会：

- 创建 `.env`（权限 600）并生成 `JWT_SECRET`；从不打印密钥，也不会自动更换已有弱密钥。
- 为 uid 1000 准备 `./data`。
- 写入 `HRT_BIND_HOST=127.0.0.1`、`HRT_PORT=8787`、`PUBLIC_APP_ORIGIN=https://hrt.example.com`、`TRUSTED_IP_SOURCE=x-forwarded-for`。
- 构建并启动 `docker compose -p oyama-hrt up -d --build`，等待 `http://127.0.0.1:8787/api/transparency`。
- 打印反向代理配置片段；不会替您修改 Caddy/nginx。

### 3.3 配置 Caddy（或 nginx）

按官方软件包或发行版软件包安装 Caddy，然后编辑 `/etc/caddy/Caddyfile`：

```caddyfile
hrt.example.com {
    @wrangler_admin path /cdn-cgi/*
    respond @wrangler_admin 404

    reverse_proxy 127.0.0.1:8787
}
```

校验并重载：

```bash
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl enable --now caddy
sudo systemctl reload caddy
sudo journalctl -u caddy -n 50 --no-pager
```

Caddy 会自动申请并续期 TLS 证书、设置/覆盖 `X-Forwarded-For`，并拦截 Wrangler 的 `/cdn-cgi/*` 管理路径。如果改用 nginx，请安装已修补版本（`1.30.6+` 或 `1.31.7+`），拦截 `location /cdn-cgi/`，用 `$remote_addr` 覆盖 `X-Forwarded-For`（不要追加客户端自带值）；完整 nginx 配置见 [DEPLOYMENT-CLEARNET.zh-CN.md](./DEPLOYMENT-CLEARNET.zh-CN.md)。

验证：

```bash
docker compose -p oyama-hrt ps
curl -fsS http://127.0.0.1:8787/api/transparency
curl -fsS https://hrt.example.com/api/transparency
ss -lntp | grep 8787
```

`ss` 必须只显示 `127.0.0.1:8787`。`compose.yaml` 已设置 `restart: unless-stopped`；启用 Docker 服务（`systemctl enable docker`）可让容器在重启后自动恢复。

### 3.4 Docker 设置与日常操作

- `.env` 位于仓库根目录，权限 600。修改可选设置（`ADMIN_USERNAME`/`ADMIN_PASSWORD`、`REMINDERS_ENABLED`、`VAPID_*`、原始 `hrt://`、F2F 托管）后使用 `docker compose up -d --force-recreate` 应用；`docker compose restart` 不会重新加载 `.env`。
- 日志：`docker compose -p oyama-hrt logs -f`（不会打印密钥）。
- 停止但保留数据：`docker compose -p oyama-hrt down`。
- 健康检查：`GET /api/transparency` 返回公开聚合计数，容器健康检查也使用它。
- 提醒：`REMINDERS_ENABLED=1` 会在容器内运行每 5 分钟一次的提醒发送器，首次启动在 `data/reminders/` 生成 VAPID 密钥；请在停止容器后备份 `./data`。不需要提醒时保持关闭即可减少暴露面。
- 原始 `hrt://`：可选，见 [wiki/Deployment-Docker.md](../wiki/Deployment-Docker.md#optional-hrt-transport)。仅对需要该协议的客户端直接发布 `9443`，不要通过 HTTPS 网页代理转发。
- Docker 容器内不执行 Cloudflare 上每 6 小时的清理任务；过期数据在访问时惰性检查。这属于清理缺口，不是访问控制绕过。

## 4. 原生 Node + systemd 部署（进阶）

仅在不想使用 Docker 且能自行维护服务时选择此路径。它在 systemd 下运行 Wrangler 的本地 workerd 运行时，并使用本地 D1/R2 持久化。

### 4.1 环境要求与预检

- 使用 systemd 的 Linux。
- Node.js **22.23.4+** 与 npm（2026 年 10 月安全基线；更旧的 Node 22 补丁无法通过预检）。
- 原生模块构建工具链（Debian/Ubuntu 的 `build-essential`、Python 3、make/g++，其他发行版安装等价工具）、Git、OpenSSL、curl。
- Caddy 或已修补的 nginx（`1.30.6+` 或 `1.31.7+`）。
- 专用系统用户 `hrt` 与数据目录 `/var/lib/hrt-tracker`。

克隆仓库并在安装任何东西前运行只读 VPS 预检：

```bash
cd /opt/hrt-tracker
./scripts/Dependency-Detection.sh --vps
```

它会检查 Linux、systemd、架构、Node/npm 版本、Git、构建工具链、OpenSSL、curl、磁盘/内存、端口、`/opt`、数据目录、`.dev.vars`，以及 Caddy 或已修补的 nginx。它从不使用 `sudo`、不写文件；支持 `--json` 供自动化使用。

### 4.2 以 `hrt` 用户安装应用

```bash
sudo useradd --system --home /opt/hrt-tracker --shell /usr/sbin/nologin hrt
sudo mkdir -p /opt/hrt-tracker /var/lib/hrt-tracker
sudo chown hrt:hrt /opt/hrt-tracker /var/lib/hrt-tracker

sudo -u hrt git clone --depth 1 \
  https://github.com/SmirnovaOyama/Oyama-s-HRT-Tracker.git /opt/hrt-tracker
cd /opt/hrt-tracker
sudo -u hrt npm ci
sudo -u hrt npm run build
```

生产环境应在有发布标签后固定到标签（`sudo -u hrt git fetch --tags && sudo -u hrt git checkout <release-tag>`）。部署未打标签的 `main` 不属于生产版本。

### 4.3 配置 `.dev.vars`

Wrangler 把 `.dev.vars` 作为 Worker 绑定读取；普通 shell 环境变量**不是**绑定。以 `hrt` 用户创建 `/opt/hrt-tracker/.dev.vars`，权限 `600`：

```bash
sudo -u hrt install -m 600 /dev/null /opt/hrt-tracker/.dev.vars
sudo -u hrt tee /opt/hrt-tracker/.dev.vars >/dev/null <<'EOF'
JWT_SECRET='replace-with-openssl-rand-base64-48'
# 可选内置管理员：两项同时设置或同时留空。
# ADMIN_USERNAME='admin'
# ADMIN_PASSWORD='a-unique-long-password'
TRUSTED_IP_SOURCE='x-forwarded-for'
PUBLIC_APP_ORIGIN='https://hrt.example.com'
ENVIRONMENT='production'
EOF
```

用 `openssl rand -base64 48` 生成 `JWT_SECRET` 并替换。Worker 会用 HTTP 503 拒绝弱密钥或已知弱词。保持 `.dev.vars` 权限 600，切勿提交。

原生模式下如需用药提醒，需要在 `.dev.vars` 中配置 Web Push 密钥对并设置定时器（见下文）。用 `npm run reminders:keys` 只生成**一次**密钥对（每次运行都会生成新对并使现有设备订阅失效），然后加入：

```dotenv
VAPID_PUBLIC_KEY='...'
VAPID_PRIVATE_KEY='...'
# 可选：随推送发送的 mailto: 或 https: 联系方式
VAPID_SUBJECT='mailto:admin@example.com'
```

可选的原始 `hrt://` 见 4.6 节。

### 4.4 应用数据库迁移

```bash
cd /opt/hrt-tracker
sudo -u hrt node ./docker/reconcile.mjs hrt-tracker-prod \
  --local --persist-to /var/lib/hrt-tracker
sudo -u hrt ./node_modules/.bin/wrangler d1 migrations apply \
  hrt-tracker-prod --local --persist-to /var/lib/hrt-tracker
```

`reconcile.mjs` 是幂等的，用于兼容旧版本创建的数据目录；迁移命令会应用全部缺失迁移。每次升级都应在启动新代码前重新执行两者。

### 4.5 systemd 服务

创建 `/etc/systemd/system/hrt-tracker.service`：

```ini
[Unit]
Description=Oyama's HRT Tracker (Wrangler local runtime)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=hrt
Group=hrt
WorkingDirectory=/opt/hrt-tracker
# 否则 `wrangler dev` 会提供未认证的 D1/R2 管理 API。
Environment=X_LOCAL_EXPLORER=false
Environment=X_LOCAL_OBSERVABILITY=false
ExecStart=/usr/bin/npx wrangler dev --ip 127.0.0.1 --port 8787 \
  --persist-to /var/lib/hrt-tracker
Restart=on-failure
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/var/lib/hrt-tracker

[Install]
WantedBy=multi-user.target
```

启动、设为开机自启并验证：

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now hrt-tracker
sudo systemctl status hrt-tracker --no-pager
curl -fsS http://127.0.0.1:8787/api/transparency
journalctl -u hrt-tracker -n 100 --no-pager
```

服务只监听回环地址。按 3.3 节同样的方式配置 Caddy/nginx（拦截 `/cdn-cgi/*`、覆盖 `X-Forwarded-For`，并设置 `TRUSTED_IP_SOURCE=x-forwarded-for`）。确认公网只开放 22/80/443。

### 4.6 可选原始 `hrt://` 与提醒定时器

**原始 `hrt://`（可选）。** 在 `/var/lib/hrt-tracker/hrt/` 下创建证书、私钥、服务令牌与 IP 密钥：

```bash
sudo -u hrt install -d -m 700 /var/lib/hrt-tracker/hrt
sudo -u hrt openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 \
  -nodes -keyout /var/lib/hrt-tracker/hrt/server-key.pem \
  -out /var/lib/hrt-tracker/hrt/server-cert.pem \
  -days 365 -subj "/CN=hrt.example.com"
sudo -u hrt sh -c 'openssl rand -base64 48 > /var/lib/hrt-tracker/hrt/service-token'
sudo -u hrt sh -c 'openssl rand -base64 32 > /var/lib/hrt-tracker/hrt/ip-key'
sudo -u hrt chmod 600 /var/lib/hrt-tracker/hrt/server-key.pem \
  /var/lib/hrt-tracker/hrt/service-token /var/lib/hrt-tracker/hrt/ip-key
```

在 `.dev.vars` 中添加：

```dotenv
HRT_RAW_ENABLED='1'
HRT_SERVICE_TOKEN='paste-the-contents-of-service-token'
HRT_IP_KEY='paste-the-contents-of-ip-key'
```

创建第二个 systemd 服务 `/etc/systemd/system/hrt-raw.service`：

```ini
[Unit]
Description=Oyama's HRT Tracker raw hrt/1 listener
After=hrt-tracker.service
Requires=hrt-tracker.service

[Service]
Type=simple
User=hrt
Group=hrt
WorkingDirectory=/opt/hrt-tracker
Environment=HRT_RAW_ENABLED=1
Environment=HRT_RAW_PORT=9443
Environment=HRT_RAW_CERT=/var/lib/hrt-tracker/hrt/server-cert.pem
Environment=HRT_RAW_KEY=/var/lib/hrt-tracker/hrt/server-key.pem
Environment=HRT_SERVICE_TOKEN_FILE=/var/lib/hrt-tracker/hrt/service-token
Environment=HRT_WEB_ORIGIN=http://127.0.0.1:8787
ExecStart=/usr/bin/node ./hrt-server/server.mjs
Restart=on-failure
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/var/lib/hrt-tracker

[Install]
WantedBy=multi-user.target
```

重启应用、启用原始服务并检查能力端点：

```bash
sudo systemctl restart hrt-tracker
sudo systemctl daemon-reload
sudo systemctl enable --now hrt-raw
curl -fsS http://127.0.0.1:8787/api/hrt/capability
```

应返回 `{"supported":true}`。密钥与令牌文件权限必须为 `600`，否则原始服务会拒绝启动。仅向需要 `hrt://` 的客户端开放 `9443`（防火墙/安全组），不要通过 HTTPS 反向代理转发。配对还需要 Worker `.dev.vars` 中的 `HRT_RAW_ENABLED`、服务令牌与 IP 密钥。详见 [hrt-server/README.md](../hrt-server/README.md) 与 [wiki/Deployment-Docker.md](../wiki/Deployment-Docker.md#optional-hrt-transport)。

**提醒定时器（可选）。** 如果配置了 VAPID 密钥并需要用药提醒，可创建 oneshot 服务与 timer。

`/etc/systemd/system/hrt-tracker-reminders.service`：

```ini
[Unit]
Description=Send due HRT Tracker dose reminders

[Service]
Type=oneshot
ExecStart=/usr/bin/curl -fsS 'http://127.0.0.1:8787/cdn-cgi/local/scheduled?cron=*/5+*+*+*+*'
```

`/etc/systemd/system/hrt-tracker-reminders.timer`：

```ini
[Unit]
Description=Run HRT Tracker reminder sender every 5 minutes

[Timer]
OnCalendar=*:0/5
Persistent=true

[Install]
WantedBy=timers.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now hrt-tracker-reminders.timer
systemctl list-timers hrt-tracker-reminders.timer --no-pager
```

启用后查看 `journalctl -u hrt-tracker-reminders.service`。未配置 VAPID 密钥时该端点无害且不会发送通知。

## 5. 备份与恢复

务必在停止服务时同时备份**配置与数据**。数据目录包含账号、会话、加密云备份/分享、头像，以及可能生成的 VAPID/escrow 密钥；请把备份视为敏感医疗相关数据。

### Docker 备份

```bash
# 先停止容器
docker compose -p oyama-hrt down

# 在仓库根目录归档 .env 与 ./data
sudo tar -C "$(pwd)" -czf /var/backups/hrt-tracker-$(date +%F).tar.gz .env data

# 再启动
docker compose -p oyama-hrt up -d
```

把归档复制到异地并加密（例如 `age` 或 `gpg`），权限设为 `600`。

### 原生备份

```bash
sudo systemctl stop hrt-tracker
sudo tar -czf /var/backups/hrt-tracker-$(date +%F).tar.gz \
  -C /opt/hrt-tracker .dev.vars \
  -C /var/lib/hrt-tracker .
sudo systemctl start hrt-tracker
```

限制备份的属主与权限，并加密保存到异地。自定义的 systemd unit 修改与代理配置也应单独保留。

### 恢复步骤概要

1. 停止服务/容器。
2. 移走当前 `./data` 或 `/var/lib/hrt-tracker` 与当前配置（`.env` 或 `.dev.vars`）。
3. 解压所选备份到对应位置；确保 `./data` 属主为 uid `1000`（Docker），或 `/var/lib/hrt-tracker` 属主为 `hrt:hrt`（原生）。
4. 启动服务并检查 `/api/transparency`，查看 `docker compose logs` 或 `journalctl -u hrt-tracker`。
5. 不要在真实实例上为了“重新开始”删除数据目录。

在依赖备份之前，请先在另一个端口或机器上测试恢复流程。

## 6. 升级与回滚

1. 阅读发布说明与 `docs/CHANGELOG.md`。
2. 按上文备份数据与配置。
3. 拉取标签并检出目标发布标签；不要把未测试的 `main` 合并进生产。
4. Docker：在仓库根目录运行 `./install.sh --mode proxy --domain hrt.example.com --proxy caddy --yes`（或 `docker compose up -d --build`）。容器启动时自动迁移并保留 `./data`。
5. 原生：停止 `hrt-tracker`，检出标签，以 `hrt` 用户运行 `npm ci && npm run build`，再次运行 `reconcile.mjs` 与 `wrangler d1 migrations apply ... --persist-to /var/lib/hrt-tracker`，然后启动并检查日志。
6. 通过回环与 HTTPS 验证 `/api/transparency`，并用非管理员账号测试登录。

如果迁移或启动失败，请停止服务、恢复备份与旧发布标签再排查；保留失败的数据副本以便诊断。

## 7. 监控与日常维护

- **健康检查：** `curl -fsS http://127.0.0.1:8787/api/transparency` 与 `curl -fsS https://hrt.example.com/api/transparency`；容器状态看 `docker compose ps` 或 `systemctl status hrt-tracker`。
- **日志：** `docker compose -p oyama-hrt logs --tail 200` 或 `journalctl -u hrt-tracker -n 200 --no-pager`；保持 journald 轮转配置。
- **磁盘：** 检查 `df -h`、`docker system df` 与旧镜像；只在确认不需要回滚后清理无用镜像与构建缓存。
- **TLS 续期：** Caddy 自动续期；nginx/certbot 通常带 systemd timer。用 `sudo certbot renew --dry-run` 测试续期。
- **系统与依赖：** 为 Docker、Caddy/nginx、Node 与系统应用安全更新；关注发布说明与依赖公告。
- **端口：** 定期确认 `ss -lntp` 中 8787 只监听回环，防火墙只开放 22/80/443（仅在启用原始协议时额外开放 9443）。
- **访问控制：** 保持 `/opt/hrt-tracker/.dev.vars` 与 `.env` 权限 600，`./data` 或 `/var/lib/hrt-tracker` 仅服务用户可访问，SSH 仅密钥登录。

## 8. 安全清单

- [ ] `JWT_SECRET` 由 `openssl rand -base64 48` 生成，配置文件权限 600，绝不提交。
- [ ] `ADMIN_USERNAME` 与 `ADMIN_PASSWORD` 同时设置或同时留空，并使用唯一强密码。
- [ ] 公网通过 Caddy/nginx/Cloudflare 提供 HTTPS；应用端口只听回环。
- [ ] `TRUSTED_IP_SOURCE` 与唯一可信层匹配（Caddy/nginx 后为 `x-forwarded-for`，Cloudflare/Tunnel 后为 `cf`，没有代理时为 `none`）。
- [ ] 反向代理拦截 `/cdn-cgi/*`；原生 systemd 设置 `X_LOCAL_EXPLORER=false` 与 `X_LOCAL_OBSERVABILITY=false`。
- [ ] 分享链接/通行密钥需要时，`PUBLIC_APP_ORIGIN` 为 `https://hrt.example.com`。
- [ ] `ENVIRONMENT` 不是 `development`。
- [ ] 防火墙仅开放 SSH/HTTP/HTTPS（以及确有需要时的原始端口）。
- [ ] 停止服务后备份数据/配置，加密异地保存，并测试过恢复。
- [ ] 固定发布标签、执行迁移，并安排更新与系统安全补丁。
- [ ] 若启用原始 `hrt://`，证书/私钥/令牌/IP 密钥权限为 600，且 9443 仅对受信客户端开放。
- [ ] 若启用 F2F 托管，已备份 escrow 密钥；丢失后已存的 escrow 私钥无法恢复。
- [ ] nginx 已修补到 1.30.6+ 或 1.31.7+（2026 年 10 月安全版本）。

## 故障排查

| 现象                                         | 检查项                                                                                                                                                                         |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 安装在预检阶段停止                           | 运行 `./install.sh --check` 并逐项查看 `fail`；安装缺失的 Docker/Compose、启动守护进程、释放端口，或修正 `.env`/`./data` 属主。检查脚本不会自动安装软件包。                    |
| 小配置 VPS 构建失败或被终止                  | 增加 swap（`fallocate`/`mkswap`/`swapon`）或升级配置；Docker 构建与原生 `npm ci`/`npm run build` 都较耗内存。                                                                  |
| HTTPS 证书申请失败                           | DNS A/AAAA 指向本机，云服务商与主机防火墙开放 80/443，没有冲突的 Web 服务，HTTP-01 期间 DNS 未开启代理。                                                                       |
| 502 Bad Gateway                              | 应用容器/服务未运行或回环端口不对。检查 `docker compose ps` / `systemctl status hrt-tracker`、日志与 `curl http://127.0.0.1:8787/api/transparency`。                           |
| 所有路由（含 `/api/transparency`）都返回 503 | `JWT_SECRET` 无效或缺失（Docker `.env` 或原生 `.dev.vars`）。生成强密钥并重建/重启。                                                                                           |
| `systemctl status hrt-tracker` 反复重启      | 查看 `journalctl -u hrt-tracker -e`；常见原因包括 Node 路径不对、缺少 `.dev.vars`、迁移失败或端口冲突。                                                                        |
| 原生服务启动但无法写数据                     | `/var/lib/hrt-tracker` 属主必须是 `hrt:hrt` 并列入 `ReadWritePaths`；检查服务用户与权限。                                                                                      |
| 登录 500 或数据表缺失                        | 未执行迁移，或迁移到了错误的持久化目录。重新运行 `reconcile.mjs` 与 `wrangler d1 migrations apply ... --local --persist-to /var/lib/hrt-tracker`。                             |
| 通行密钥注册失败                             | 确认 `PUBLIC_APP_ORIGIN` 与浏览器 URL 一致、HTTPS 证书受信任且代理传递预期 Host；密码 + TOTP 降级应仍可用。                                                                    |
| 客户端 IP 不对或限流共享                     | `TRUSTED_IP_SOURCE` 与代理不匹配，或代理没有覆盖 `X-Forwarded-For`/`CF-Connecting-IP`。修正代理后重建/重启。                                                                   |
| 8787 可从公网访问                            | 检查 `.env`（`HRT_BIND_HOST`）、`compose.yaml` 端口映射、原生 `ExecStart`（`--ip 127.0.0.1`）及 UFW/云防火墙；立即修复。                                                       |
| Docker 容器 OOM / 磁盘满                     | 增加 swap/磁盘，确认回滚需求后清理无用镜像/构建缓存，并用 `journalctl -k` 检查 OOM。                                                                                           |
| 原生模式不发送提醒                           | 确认 `.dev.vars` 中 VAPID 密钥、重启服务、检查 `systemctl list-timers hrt-tracker-reminders.timer` 与 `journalctl -u hrt-tracker-reminders.service`，并在 HTTPS 浏览器中测试。 |

## 相关文档

- [DEPLOYMENT.zh-CN.md](./DEPLOYMENT.zh-CN.md) — 简明概览
- [DEPLOYMENT-CLEARNET.zh-CN.md](./DEPLOYMENT-CLEARNET.zh-CN.md) — 更详细的代理、认证与加固参考
- [DEPLOYMENT-TOR.zh-CN.md](./DEPLOYMENT-TOR.zh-CN.md) — Tor 洋葱镜像
- [DEPLOYMENT-I2P.zh-CN.md](./DEPLOYMENT-I2P.zh-CN.md) — I2P 镜像
- [wiki/Deployment.md](../wiki/Deployment.md)、[wiki/Deployment-Docker.md](../wiki/Deployment-Docker.md)、[wiki/Deployment-VPS.md](../wiki/Deployment-VPS.md) — 运维参考页
- [wiki/Security.md](../wiki/Security.md) — 安全加固与漏洞报告
- [hrt-server/README.md](../hrt-server/README.md) — 原始 `hrt/1` 监听详情
