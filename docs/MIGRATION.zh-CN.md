# 从 Oyama's HRT Tracker 迁移

Oyama's HRT Tracker 现已更名为 **Transgender HRT Tracker**。本指南说明变更内容、哪些数据继续兼容，以及浏览器、桌面端、Docker、日历和安全验证的迁移方式。

## 变更内容和项目位置

- 原托管站点 `hrt.mahiro.uk` 已停止服务，目前仅提供全部数据（包括云端备份）的单文件下载。没有公布新的官方托管实例或正式域名：`trans-core.de` 并非当前可用服务，`hrt.mahiro.uk` 也不会恢复。
- 当前规范的代码仓库是 [`fantuanmtf/Transgender-HRT-Tracker`](https://github.com/fantuanmtf/Transgender-HRT-Tracker)。旧链接（例如 `xunxunProjects/Oyama-s-HRT-Tracker`）会重定向到历史上游 `SmirnovaOyama/Oyama-s-HRT-Tracker`；请使用规范仓库获取当前代码、发布版本和文档。项目由社区共同维护。
- 截至本文撰写时（2026-12-29），更名后的仓库尚未发布新版本。发布和下载链接指向规范仓库的 [Releases 页面](https://github.com/fantuanmtf/Transgender-HRT-Tracker/releases)，下载桌面端前请先查看该页面。更名后的仓库已关闭 Issues；漏洞请通过私密安全公告渠道报告，其他变更可通过 Pull Request 参与。
- 独立的 Tools 仓库没有更名，地址仍是 [`xunxunProjects/Oyama-s-HRT-Tracker-Tools`](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker-Tools)，显示名称为 **HRT Tracker Tools**。

## 标识对应表

| 项目                             | 变更前                                               | 变更后                                                                        | 说明                                            |
| -------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------- |
| 项目名称                         | Oyama's HRT Tracker                                  | Transgender HRT Tracker                                                       | 所有用户可见名称                                |
| npm 包名                         | `oyama-s-hrt-tracker`                                | `transgender-hrt-tracker`                                                     | Cargo 包名继续保留为 `hrt-tracker`              |
| Tauri 标识符                     | `com.smirnovayama.hrttracker`                        | `com.fantuanmtf.transgenderhrttracker`                                        | 会改变桌面端 WebView 数据目录，见下文桌面端迁移 |
| CSS 设计 token                   | `src/styles/oyama-tokens.css`                        | `src/styles/transgender-hrt-tokens.css`                                       | 仅源文件名变更                                  |
| ICS PRODID / UID 后缀            | `-//Oyama Tracker//Plan//EN`、`@oyama-tracker`       | `-//Transgender HRT Tracker//Plan//EN`、`@transgender-hrt-tracker`            | 不会改写已有日历事件，请重新导出                |
| 导出文件名                       | `oyama-tracker-*`、`oyama-plan.ics`                  | `transgender-hrt-tracker-*`、`transgender-hrt-plan.ics`                       | 包括年度回顾和图片导出                          |
| 完整备份格式                     | `oyama-hrt-complete-backup`                          | `transgender-hrt-complete-backup`                                             | 新导出使用新格式；旧格式仍可导入                |
| Compose 项目 / 容器              | `oyama-hrt` / `hrt-tracker`                          | `transgender-hrt-tracker` / `transgender-hrt-tracker`                         | 数据卷 `./data:/data` 不变                      |
| Docker 镜像                      | `hrt-tracker:local`、旧 GHCR 路径                    | `transgender-hrt-tracker:local`、`ghcr.io/fantuanmtf/transgender-hrt-tracker` | `docker-publish.yml` 根据新仓库名生成 GHCR 路径 |
| Cloudflare Worker / D1 / R2 资源 | `hrt-tracker`、`hrt-tracker-prod`、`mahiro-contents` | 保持不变                                                                      | 刻意保留资源名、ID 和绑定，避免已有部署丢数据   |

## 浏览器 / 网页版用户

本地数据保持原位。`localStorage` 与 IndexedDB 的键名没有改变，包括仍然使用 `oyama-picture-options` 的图片选项设置。更名不会删除或移动浏览器中已有数据。

- 现在导出完整备份会写入 `transgender-hrt-complete-backup` 格式。
- 导入完整备份仍接受旧版 `oyama-hrt-complete-backup` 格式，包括使用旧格式前缀计算 `sourceAccount` 标签的备份。旧备份可照常导入；下次导出时才会写入新格式。
- 在你再次导出之前，旧备份文件不会被自动改写。

> **备份格式警告：** 新导出的完整备份使用 `transgender-hrt-complete-backup`。
> 旧版本应用（截至并包括 1.6.0）会拒绝该格式；截至本文撰写时，Tools 客户端
> `hrt-cold` 与 `hrt-tool` 也只接受旧格式 `oyama-hrt-complete-backup`。如果你依赖
> 这些客户端，请在升级前保留一份旧格式完整备份；在 Tools 支持新格式之前，不要只保留
> 新格式备份。详见 `docs/backup-schema-audit/BACKUP_TEST_VECTORS.md` 的 BTV-20。

## 桌面端用户

Tauri 应用标识符已从 `com.smirnovayama.hrttracker` 改为 `com.fantuanmtf.transgenderhrttracker`。桌面操作系统按标识符保存 WebView 数据目录，因此新应用不会自动读取旧应用的本地数据。

1. 更新或卸载旧桌面应用之前，先打开旧应用并导出**完整备份**。
2. 安装新的 **Transgender HRT Tracker** 桌面版。
3. 在新应用中导入完整备份。旧版备份按上面的说明兼容。
4. 确认记录已经恢复后，再清理旧应用的数据。

不要假设旧桌面数据会自动出现在新应用中。

## Docker 和自托管用户

Docker Compose 项目、服务、容器和本地镜像名已改为 `transgender-hrt-tracker`。数据挂载 `./data:/data` 和 `Dockerfile` 中的内部数据库名保持不变，因此可以继续使用原有数据。

如果旧栈仍然存在，`scripts/docker-install.sh` 会拒绝启动，并提示先安全停止旧栈。对于旧的默认 Compose 项目：

```sh
docker compose -p oyama-hrt down
```

如果你是用其他方式启动的：

- 在名称不同的目录里直接运行 `docker compose up`：找到它实际的 Compose 项目名，再运行 `docker compose -p <project> down`；
- 手动运行 `docker run --name hrt-tracker`：运行 `docker stop hrt-tracker` 并删除旧容器；
- 其他任何挂载了当前代码目录 `./data` 的运行中容器：`scripts/docker-install.sh` 都会检测到，打印对应的停止命令并拒绝启动。该检查在端口预检之前运行，所以旧端口被占用不会掩盖升级提示。

然后从当前代码目录启动新栈。不要删除 `./data`，新栈会复用同一个挂载目录。`scripts/Dependency-Detection.sh` 能识别新栈，并对旧的 `hrt-tracker` 容器或其他挂载 `./data` 的运行中容器发出警告，但不会自动删除容器。

已有的 Cloudflare 部署中，Worker 名称 `hrt-tracker`、D1 数据库名称/ID（`hrt-tracker-prod`）和 R2 存储桶（`mahiro-contents`）均未改变。此次更名不会迁移或重命名这些部署资源。

## 日历用户

ICS 导出使用新的产品标识和事件 UID 后缀（`@transgender-hrt-tracker`）。应用没有 ICS 导入解析器，无法改写已经导入日历的事件：

1. 删除或停止不再需要的旧订阅/旧导入事件。
2. 重新导出用药方案，得到 `transgender-hrt-plan.ics`。
3. 将新文件导入日历。

在你替换之前，旧提醒会保留旧 UID；新导出不会自动更新那些旧事件。

## 发布签名和安全密钥

旧 GPG 发布密钥指纹 **`D8673DAE5E8222E597564DC20BAE60175E7820DB`**（uid 为 `xunxunProjects`，来自 `v1.6.0` 发布资产 `oyama-release-key.asc`）已被**吊销**。旧密钥生成的签名只应视为历史记录，不能用来信任新版本。旧文档曾提到名为 `xunxunProjects-public.asc` 的密钥文件，与实际随 `v1.6.0` 发布的资产不一致。

新的发布密钥指纹为：

`74E9A1F9139AE1037205C2C97F48C5124D0D5298E1869D676960F8D2ACE56096`

目前还没有经过验证的新公钥下载地址、密钥服务器身份、密钥文件名、签名产物或签名声明；不要仅因为某个密钥使用了新项目名称就信任它。将来版本发布公钥和签名后，请先核对指纹再验证：

```sh
gpg --show-keys --with-fingerprint <published-key-file>
# 先确认完整指纹与上面一致，再信任该密钥。
gpg --verify <artifact>.sig <artifact>
```

## 自托管和 Cloudflare

维护者的域名与 Cloudflare 配置由 [@SweetSophia](https://github.com/SweetSophia) 在仓库外处理；本仓库不会替您配置或部署这些账户。自托管 Cloudflare 部署时，Workers Paid 套餐（每月 5 美元）足以满足部署指南中登录和数据库查询的需求。目前没有新的官方托管实例上线。

## 捐款政策

此前的资助投票及其分配方案已结束。捐赠现在归当前维护者所有，不再属于旧项目团队。

当前分配比例为：

- 40% — [@fantuanmtf](https://github.com/fantuanmtf)（服务器费用）
- 40% — [@SweetSophia](https://github.com/SweetSophia)
- 20% — 项目开发与维护

迁移 `0022_drop_vote_and_donation_addresses.sql` 会删除旧的投票表与捐赠地址表，并保留 `donation_trades`。唯一公布的捐赠地址是 Monero `868Nd59CYJhdBh1E2An4b99BffG99PBxL8tU9PDU3PxWeLAebFgSahD1kqw3t8PafDF48FTN9UF5Sfj3WpYdHkPxEMdShJJ`；其他币种通过应用内支持页面（无需登录）兑换。已公布的渠道见 [`docs/DONATE.zh-CN.md`](DONATE.zh-CN.md)，英文版见 [`docs/DONATE.md`](DONATE.md)。

---

English migration guide: [`MIGRATION.md`](MIGRATION.md).
