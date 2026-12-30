# 桌面端与移动端打包指南

本文说明如何为 **Oyama's HRT Tracker** 构建可分发安装包：macOS DMG、Windows MSI 与 NSIS `.exe`、Linux AppImage/deb/rpm，以及 Android APK，并列出各平台依赖、构建命令与输出路径。

[English](./PACKAGING.md) | 简体中文

如果目标是部署服务而不是打包客户端，请见 [DEPLOYMENT.zh-CN.md](./DEPLOYMENT.zh-CN.md)。

## 支持矩阵

| 目标                  | 发布 CI 是否构建？ | 本地构建                              | 需要的主机                        | 输出位置                                              |
| --------------------- | ------------------ | ------------------------------------- | --------------------------------- | ----------------------------------------------------- |
| Web / PWA             | Cloudflare 部署    | `npm run build`                       | 任意系统                          | `dist/`（部署到 Cloudflare 或 Docker）                |
| macOS DMG             | 是，通用 DMG       | 是，`./package-macos.sh` 或 Tauri CLI | macOS                             | `src-tauri/target/<target>/release/bundle/dmg/*.dmg`  |
| Windows MSI           | 是                 | 是，Tauri CLI                         | Windows                           | `src-tauri/target/release/bundle/msi/*.msi`           |
| Windows NSIS `.exe`   | 否                 | 是，`--bundles nsis`                  | Windows                           | `src-tauri/target/release/bundle/nsis/*.exe`          |
| Linux AppImage        | 否                 | 是，`--bundles appimage`              | Linux                             | `src-tauri/target/release/bundle/appimage/*.AppImage` |
| Linux `.deb` / `.rpm` | 否                 | 是，`--bundles deb,rpm`               | Linux                             | `src-tauri/target/release/bundle/{deb,rpm}/`          |
| Android APK           | 否                 | 需要先初始化 Tauri Android            | Linux/macOS/Windows + Android SDK | `src-tauri/gen/android/app/build/outputs/apk/`        |

仓库的 `src-tauri/tauri.conf.json` 默认打包目标为 `["dmg", "app", "msi"]`，因此 Linux 与 NSIS 打包需要命令行加 `--bundles` 覆盖（或修改配置）。现有发布流程（`.github/workflows/release.yml`）只构建 macOS 通用 DMG 与 Windows MSI，没有 Linux 或 Android 任务。Android 尚未配置：仓库中没有 `src-tauri/gen/android` 工程。

## 通用依赖

- **Node.js 22.23.4+** 与 npm（CI 使用 Node 22，安全基线是 22.23.4）。
- **Git** 与仓库克隆。
- 通过 [rustup](https://rustup.rs/) 安装的 **Rust stable**；Tauri 2 版本由 `src-tauri/Cargo.lock` 锁定（当前为 Tauri 2.12.7）。
- 下面列出的各平台系统依赖。
- PR 中不需要修改版本号；`python3 scripts/set_version.py --check` 会检查 `package.json`、lock 文件、`src-tauri/tauri.conf.json` 与 Cargo 文件版本是否一致。

在仓库根目录安装一次前端依赖：

```bash
npm ci
```

`npm run tauri:build` 会先通过 `beforeBuildCommand` 运行 `npm run build`（Vite 生产构建），再编译 Rust 外壳并打包。`npm run tauri:dev` 用于开发，见 [wiki/Deployment-Local.md](../wiki/Deployment-Local.md)。

### 桌面端的 `VITE_API_ORIGIN`

桌面外壳通过自定义协议加载前端，相对路径 `/api` 无法到达服务器。构建时要把 `VITE_API_ORIGIN` 设为你的 API/Worker 地址：

```bash
VITE_API_ORIGIN=https://hrt.example.com npm run tauri:build
```

- 必须是**纯 HTTP(S) origin**：协议 + 主机（+ 端口），不能带路径、查询、片段或凭据。例如 `https://hrt.example.com`、`http://127.0.0.1:8787`。`scripts/tauri.mjs` 也接受并规范化末尾斜杠。
- `scripts/tauri.mjs` 会校验该值，并把它注入 Tauri 的 `connect-src` CSP（开发与发布构建都生效）；值不合法会直接终止构建。
- 不设置时，本地优先功能（数据保存在本机）仍然可用，但登录、云备份、分享链接等服务器功能无法连接。发布流程要求仓库变量 `VITE_API_ORIGIN` 非空，否则会失败。

## macOS DMG

### 环境依赖

- Mac 与 **Xcode Command Line Tools**：
  ```bash
  xcode-select --install
  ```
- Node.js 22.23.4+、npm、Git。
- 通过 rustup 安装 Rust stable：
  ```bash
  curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y
  source "$HOME/.cargo/env"
  ```
- Rust 目标：
  - 当前 Mac（`./package-macos.sh` 默认）：Apple 芯片 `aarch64-apple-darwin`，Intel `x86_64-apple-darwin`。
  - 通用 DMG（两种架构）：两个目标都需要。

  ```bash
  rustup target add aarch64-apple-darwin x86_64-apple-darwin
  ```

### 个人打包脚本：`./package-macos.sh`

仓库根目录的脚本用于给自己打 DMG，并且会**先检查依赖**。缺少任何必需项时，它会列出全部失败项与修复命令，在运行 `npm ci` 或开始构建之前退出。

```bash
./package-macos.sh --check
./package-macos.sh --api-origin https://hrt.example.com
./package-macos.sh --universal --api-origin https://hrt.example.com
```

| 选项               | 含义                                                                                            |
| ------------------ | ----------------------------------------------------------------------------------------------- |
| `--check`          | 只运行环境预检并退出。                                                                          |
| `--universal`      | 构建同时支持 Apple 芯片与 Intel Mac 的通用 DMG（需要两个 Rust 目标）。默认只构建当前 Mac 架构。 |
| `--api-origin URL` | 设置 `VITE_API_ORIGIN`（也可通过环境变量 `VITE_API_ORIGIN` 提供）。                             |
| `--skip-install`   | 跳过 `npm ci`，复用已有 `node_modules`。                                                        |
| `-h`, `--help`     | 显示帮助。                                                                                      |

预检通过后，脚本会：

1. 运行 `npm ci`（除非传入 `--skip-install`）。
2. 运行 `VITE_API_ORIGIN=... npm run tauri:build -- --target <rust-target>`。
3. 输出生成的 DMG 路径：`src-tauri/target/<target>/release/bundle/dmg/`。

目标名称：`aarch64-apple-darwin`（Apple 芯片）、`x86_64-apple-darwin`（Intel）、`universal-apple-darwin`（通用）。

### 手动 Tauri 构建

```bash
# 当前 Mac 架构
npm run tauri:build -- --target "$(uname -m | sed 's/arm64/aarch64/; s/x86_64/x86_64/')-apple-darwin"

# 通用 DMG（需要两个 Rust 目标）
VITE_API_ORIGIN=https://hrt.example.com npm run tauri:build -- --target universal-apple-darwin
```

输出：`src-tauri/target/<target>/release/bundle/dmg/*.dmg`。

### 签名、公证与 Gatekeeper

`src-tauri/tauri.conf.json` 在未配置 Apple Developer ID 时使用临时签名（`signingIdentity: "-"`）。临时签名/未公证的 DMG 自己使用没问题，但首次打开时 macOS Gatekeeper 会提示。请先尝试打开一次，然后到 **系统设置 → 隐私与安全性** 点击 **仍要打开**，或运行：

```bash
xattr -dr com.apple.quarantine "/Applications/Oyama's HRT Tracker.app"
```

发布流程在配置以下仓库 Secrets 后会自动签名并公证（本地构建也可以导出同名环境变量）：

- `APPLE_CERTIFICATE` — Developer ID Application `.p12` 的 base64
- `APPLE_CERTIFICATE_PASSWORD`
- `APPLE_SIGNING_IDENTITY`
- `APPLE_ID`
- `APPLE_PASSWORD` — App 专用密码
- `APPLE_TEAM_ID`

未配置时发布包为临时签名，发布说明会附带上面的 Gatekeeper 打开方法。

## Windows MSI 与 NSIS `.exe`

### 环境依赖

- Windows 10/11 x64 主机（实际构建需要 Windows；这里不支持从 Linux 交叉编译）。
- **Microsoft C++ Build Tools**，安装 **使用 C++ 的桌面开发** 工作负载（包含 MSVC 与 Windows SDK），可通过 Visual Studio Build Tools 或 Visual Studio Community 安装。
- **WebView2 Runtime**（Windows 10/11 通常已预装，否则安装 Evergreen Runtime）。
- 通过 rustup 安装 **Rust MSVC 工具链**，例如：
  ```powershell
  winget install Rustlang.Rustup
  rustup default stable-msvc
  ```
  用 `rustup toolchain list` 确认默认主机工具链为 `stable-x86_64-pc-windows-msvc`。
- Node.js 22.23.4+、npm、Git。
- WiX 与 NSIS 工具：Tauri CLI 首次构建时会下载/打包所需工具，请允许联网；离线环境请先手动安装 Tauri 打包所需工具。

### 在 PowerShell 中构建

```powershell
npm ci

# MSI（默认配置的打包目标）
$env:VITE_API_ORIGIN = "https://hrt.example.com"
npm run tauri:build

# NSIS .exe 安装包
npm run tauri:build -- --bundles nsis

# 同时生成 MSI 与 NSIS .exe
npm run tauri:build -- --bundles msi,nsis
```

输出：

- MSI：`src-tauri/target/release/bundle/msi/*.msi`
- NSIS：`src-tauri/target/release/bundle/nsis/*.exe`

不传 `--target` 时 Tauri 输出到 `src-tauri/target/release/...`；如果传入目标，则使用 `src-tauri/target/<target>/release/...`。

未签名的安装包会触发 Microsoft SmartScreen 的“Windows 已保护你的电脑”提示；个人使用时点击 **更多信息 → 仍要运行**。当前发布流程只生成 MSI，且未配置 Windows 代码签名。

## Linux AppImage、deb 与 rpm

### 环境依赖

先安装对应发行版的 Tauri 2 系统库，再通过 rustup 安装 Rust stable 及 Node.js 22.23.4+。

**Debian / Ubuntu**（Debian 12 Bookworm / Ubuntu 24.04 Noble 或更新版本；使用 webkit2gtk 4.1）：

```bash
sudo apt update
sudo apt install -y libwebkit2gtk-4.1-dev build-essential curl wget file \
  libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev \
  patchelf libfuse2
```

Ubuntu 24.04 的 FUSE 2 运行库包名为 `libfuse2t64`，较旧版本为 `libfuse2`。`patchelf` 与 FUSE 用于打包/运行 AppImage。

**Fedora：**

```bash
sudo dnf install -y webkit2gtk4.1-devel openssl-devel curl wget file \
  libappindicator-gtk3-devel librsvg2-devel patchelf
sudo dnf group install -y "C Development Tools and Libraries"
```

**Arch Linux：**

```bash
sudo pacman -S --needed webkit2gtk-4.1 base-devel curl wget file openssl \
  appmenu-gtk-module libappindicator-gtk3 librsvg xdotool patchelf
```

Rust：

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y
source "$HOME/.cargo/env"
# 主机架构不需要额外 target，默认 stable 工具链即可。
```

### 构建

```bash
npm ci
VITE_API_ORIGIN=https://hrt.example.com npm run tauri:build -- --bundles appimage
# 或一次生成多种格式：
VITE_API_ORIGIN=https://hrt.example.com npm run tauri:build -- --bundles appimage,deb,rpm
```

输出（默认主机目标）：

- AppImage：`src-tauri/target/release/bundle/appimage/*.AppImage`
- deb：`src-tauri/target/release/bundle/deb/*.deb`
- rpm：`src-tauri/target/release/bundle/rpm/*.rpm`

注意：

- `tauri.conf.json` 默认不包含这些打包目标，必须像上面那样传 `--bundles`（或在本地临时修改配置）。
- AppImage 运行时需要 FUSE；没有 FUSE 时可以运行 `./Your.AppImage --appimage-extract-and-run`，或安装 `libfuse2`/`libfuse2t64`。
- AppImage 不会打包 glibc：请在需要支持的最旧发行版上构建，而不是在很新的系统上构建。
- 请在相同 CPU 架构上构建；AppImage 工具无法在 x86_64 主机上交叉编译 ARM 二进制。
- 当前发布流程没有 Linux 任务，请本地构建并自行分发产物。

## Android APK

仓库目前**尚未配置 Android**：没有 `src-tauri/gen/android` 工程，`scripts/tauri.mjs` 也只处理 `dev` 与 `build`。发布流程不会构建 APK。下面是通过 Tauri 2 自行添加时的步骤。

### 环境依赖

- **JDK 17**（设置 `JAVA_HOME`）。
- **Android Studio** 或独立的 Android SDK 命令行工具，并安装：
  - Android SDK Platform（API 24 或更新），
  - Android SDK Platform-Tools，
  - Android SDK Build-Tools，
  - Android SDK Command-line Tools，
  - Android NDK（Side by side）。
- 设置 `ANDROID_HOME` 指向 SDK 路径（必要时设置 `NDK_HOME`）。
- Rust 目标：
  ```bash
  rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
  ```
- Node.js 22.23.4+、npm、Git。

### 构建步骤

```bash
npm ci
npm run tauri -- android init     # 生成 src-tauri/gen/android（按需提交或保留）
npm run tauri -- android build --apk
```

APK 输出位于 `src-tauri/gen/android/app/build/outputs/apk/` 下（具体变体目录取决于 Tauri/Gradle 模板）。发布签名需要在生成的 Gradle 工程中配置 keystore，可参考 Tauri 的 Android 签名文档。

**远程 API 注意事项：** 桌面 CSP 包装脚本（`scripts/tauri.mjs`）还没有 Android 模式。如果 Android 应用需要连接服务器，必须把 `VITE_API_ORIGIN` 注入 CSP（向 Tauri 传包含 `connect-src` 的 `--config` 覆盖，或扩展包装脚本），并在构建前端时设置 `VITE_API_ORIGIN`。否则应用内的本地优先功能仍可用，但登录、云备份与分享链接无法访问服务器。

### 更简单的 Android 替代方案

- 把网站安装为 **PWA**：在 Chrome 中打开你的 HTTPS 部署，使用“安装应用/添加到主屏幕”，无需构建 APK。
- 用 [Bubblewrap](https://github.com/GoogleChromeLabs/bubblewrap) 或 Android Studio 把 HTTPS PWA 封装为 **Trusted Web Activity**。这需要 JDK 与 Android SDK，但不需要 Rust/Tauri。为域名配置 Digital Asset Links。

## 发布 CI 行为

`.github/workflows/release.yml` 在推送匹配 `v[0-9]+.[0-9]+.[0-9]+` 的标签时运行：

1. `prepare` 检查标签是否在 `main` 上，运行 `python3 scripts/set_version.py --check "${TAG#v}"`，然后创建 GitHub Release 草稿。
2. 桌面矩阵构建：
   - **macOS**（`macos-15`）：安装 `aarch64-apple-darwin` 与 `x86_64-apple-darwin` 两个目标，运行 `--target universal-apple-darwin`，上传 `src-tauri/target/universal-apple-darwin/release/bundle/dmg/*.dmg`。
   - **Windows**（`windows-latest`）：构建 MSI，上传 `src-tauri/target/release/bundle/msi/*.msi`。
3. 构建需要仓库变量 `VITE_API_ORIGIN`，为空会失败。
4. 可选的 Apple 签名/公证 Secrets 即上文的 `APPLE_*` 变量；未配置时 macOS 产物为临时签名，发布说明会提示 Gatekeeper 的打开方式。
5. 两个构建任务都成功后，Release 从草稿正式发布。

没有 Linux 或 Android 发布任务。`docker-publish.yml` 会在 PR 中验证构建，并在 `main`、版本标签或手动运行时把 `linux/amd64` 与 `linux/arm64` 容器镜像发布到 GHCR。

## 故障排查

| 问题                                      | 解决方法                                                                                                                       |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `macOS is required` / `xcode-select` 报错 | 在 Mac 上运行 `./package-macos.sh`，并执行 `xcode-select --install` 安装 Xcode Command Line Tools。                            |
| Mac 构建提示缺少 Rust 目标                | `rustup target add aarch64-apple-darwin x86_64-apple-darwin`（或只安装当前 Mac 需要的目标）。                                  |
| Gatekeeper 阻止打开 DMG 应用              | 在 系统设置 → 隐私与安全性 中点击“仍要打开”，或运行 `xattr -dr com.apple.quarantine "/Applications/Oyama's HRT Tracker.app"`。 |
| Windows 构建找不到 `cl.exe` / 链接器      | 安装带 **使用 C++ 的桌面开发** 的 Visual Studio Build Tools，并使用 MSVC Rust 工具链。                                         |
| Windows NSIS 离线构建失败                 | 先在联网环境让 Tauri CLI 下载 NSIS/WiX，或手动安装相应工具。                                                                   |
| 找不到 `webkit2gtk-4.1`                   | 使用 Debian 12/Ubuntu 24.04+ 或对应发行版包；Tauri 2 需要 webkit2gtk 4.1，而不是 4.0。                                         |
| AppImage 无法启动                         | 安装 `libfuse2`（Ubuntu 24.04 为 `libfuse2t64`），或运行 `./app.AppImage --appimage-extract-and-run`。                         |
| `VITE_API_ORIGIN must be ...`             | 使用纯 `http(s)://host[:port]` origin，不要带路径、查询、片段或凭据。                                                          |
| 版本检查失败                              | 不要在 PR 中改版本号；运行 `python3 scripts/set_version.py --check` 并确保各版本文件一致。                                     |
| `npm ci` 因 Node 版本失败                 | 安装 Node.js 22.23.4+ 后重新运行 `npm ci`。                                                                                    |
| Android Gradle/SDK 报错                   | 确认 `JAVA_HOME` 为 JDK 17、`ANDROID_HOME` 指向 SDK、NDK 已按 Side by side 安装，并已添加所需 Rust 目标。                      |
