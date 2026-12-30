#!/bin/sh
# Build a macOS DMG for personal use.
#
# The script runs a dependency preflight first (macOS, Xcode Command Line Tools,
# Node.js 22.23.4+, npm, Rust toolchain, and the required Rust target). If
# anything required is missing it lists the exact fix and exits before running
# npm ci or the build. It can also run the preflight alone with --check.
set -eu

REPO_ROOT=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd -P)
cd "$REPO_ROOT"

NODE_MIN=22.23.4
API_ORIGIN=${VITE_API_ORIGIN:-}
UNIVERSAL=0
CHECK_ONLY=0
SKIP_INSTALL=0
FAILS=0
WARNINGS=0

usage() {
    cat <<'EOF'
Usage: ./package-macos.sh [options]

Build a macOS .dmg of Oyama's HRT Tracker on a Mac for personal use. The
script checks all dependencies before it installs packages or builds anything.

Options:
  --check              Run the environment preflight only and exit
  --universal          Build one universal DMG for Apple silicon and Intel Macs
                       (requires both Rust targets; default builds for this Mac)
  --api-origin URL     Set VITE_API_ORIGIN (bare http(s) origin, no path), for
                       example https://hrt.example.com. Can also be set through
                       the VITE_API_ORIGIN environment variable.
  --skip-install       Skip npm ci and use the existing node_modules
  -h, --help           Show this help

Dependencies checked first:
  macOS, Xcode Command Line Tools (xcode-select --install),
  Node.js 22.23.4+ and npm, Rust via rustup (cargo + rustc),
  Rust target(s) for this Mac or both targets for --universal.

The build result is written to:
  src-tauri/target/<target>/release/bundle/dmg/*.dmg

Without --api-origin the app still works local-first, but sign-in, cloud
backup, and share links need a server; pass its origin to enable them.

The app is ad-hoc signed unless Apple signing variables are configured, so
macOS Gatekeeper may ask you to confirm the first launch. See docs/PACKAGING.md.

Examples:
  ./package-macos.sh --check
  ./package-macos.sh
  ./package-macos.sh --api-origin https://hrt.example.com
  ./package-macos.sh --universal --api-origin https://hrt.example.com
EOF
}

ok() {
    printf '  [ok]   %s\n' "$*"
}

info() {
    printf '  [info] %s\n' "$*"
}

warn() {
    WARNINGS=$((WARNINGS + 1))
    printf '  [warn] %s\n' "$*"
}

fail() {
    FAILS=$((FAILS + 1))
    printf '  [fail] %s\n' "$*"
}

section() {
    printf '\n%s\n' "$1"
}

version_ge() {
    awk -v have="$1" -v want="$2" 'BEGIN {
        sub(/^v/, "", have); sub(/^v/, "", want);
        split(have, h, "."); split(want, w, ".");
        for (i = 1; i <= 3; i++) {
            if ((h[i] + 0) > (w[i] + 0)) exit 0;
            if ((h[i] + 0) < (w[i] + 0)) exit 1;
        }
        exit 0;
    }'
}

valid_api_origin() {
    origin=$1
    case $origin in
        http://*|https://*) ;;
        *) return 1 ;;
    esac
    rest=${origin#*://}
    case $rest in
        */) rest=${rest%/} ;;
    esac
    case $rest in
        ''|*/*|*'?'*|*'#'*|*'@'*|*' '*|*"	"*) return 1 ;;
    esac
    return 0
}

while [ "$#" -gt 0 ]; do
    case $1 in
        -h|--help)
            usage
            exit 0
            ;;
        --check)
            CHECK_ONLY=1
            shift
            ;;
        --universal)
            UNIVERSAL=1
            shift
            ;;
        --api-origin)
            [ "$#" -ge 2 ] || {
                printf 'Error: --api-origin requires a value\n' >&2
                exit 2
            }
            API_ORIGIN=$2
            shift 2
            ;;
        --skip-install)
            SKIP_INSTALL=1
            shift
            ;;
        *)
            printf 'Error: unknown option: %s\n\n' "$1" >&2
            usage >&2
            exit 2
            ;;
    esac
done

printf 'HRT desktop packaging prerequisite check (macOS DMG)\n'

section 'Host and Xcode'
os=$(uname -s 2>/dev/null || printf 'unknown')
if [ "$os" = 'Darwin' ]; then
    mac_version=$(sw_vers -productVersion 2>/dev/null || printf 'unknown')
    ok "macOS host ($mac_version)"
else
    fail "macOS is required to build a DMG (this host reports '$os'; run this script on a Mac)"
fi

if command -v xcode-select >/dev/null 2>&1 && xcode-select -p >/dev/null 2>&1; then
    ok "Xcode Command Line Tools: $(xcode-select -p 2>/dev/null)"
else
    fail 'Xcode Command Line Tools not found; run: xcode-select --install'
fi

section 'Node.js and npm'
if command -v node >/dev/null 2>&1; then
    node_version=$(node --version 2>/dev/null || true)
    case $node_version in
        v*) ;;
        *) node_version="v$node_version" ;;
    esac
    if version_ge "$node_version" "v$NODE_MIN"; then
        ok "Node.js $node_version (>= v$NODE_MIN)"
    else
        fail "Node.js $node_version is older than v$NODE_MIN; install Node.js 22.23.4 or newer (https://nodejs.org/ or Homebrew/nvm)"
    fi
else
    fail "Node.js not found; install Node.js v$NODE_MIN or newer (https://nodejs.org/ or Homebrew/nvm)"
fi

if command -v npm >/dev/null 2>&1; then
    npm_version=$(npm --version 2>/dev/null || true)
    ok "npm ${npm_version:-available}"
else
    fail 'npm not found; it is included with Node.js 22.23.4+'
fi

section 'Rust toolchain'
rust_install_hint='install Rust with rustup: curl --proto '\''=https'\'' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y && source "$HOME/.cargo/env"'
if command -v rustup >/dev/null 2>&1; then
    rustup_version=$(rustup --version 2>/dev/null | head -n 1 || true)
    ok "${rustup_version:-rustup available}"
else
    fail "rustup not found; $rust_install_hint"
fi
if command -v cargo >/dev/null 2>&1; then
    cargo_version=$(cargo --version 2>/dev/null || true)
    ok "${cargo_version:-cargo available}"
else
    fail "cargo not found; $rust_install_hint"
fi
if command -v rustc >/dev/null 2>&1; then
    rustc_version=$(rustc --version 2>/dev/null || true)
    ok "${rustc_version:-rustc available}"
else
    fail "rustc not found; $rust_install_hint"
fi

arch=$(uname -m 2>/dev/null || printf 'unknown')
case $arch in
    arm64) host_target=aarch64-apple-darwin ;;
    x86_64) host_target=x86_64-apple-darwin ;;
    *) host_target= ;;
esac

if [ "$UNIVERSAL" -eq 1 ]; then
    build_target=universal-apple-darwin
    required_targets='aarch64-apple-darwin x86_64-apple-darwin'
else
    if [ -n "$host_target" ]; then
        build_target=$host_target
        required_targets=$host_target
    else
        build_target=
        required_targets=
        fail "unsupported host architecture '$arch'; use an Apple silicon or Intel Mac, or pass --universal"
    fi
fi

if command -v rustup >/dev/null 2>&1 && [ -n "$required_targets" ]; then
    installed_targets=$(rustup target list --installed 2>/dev/null || true)
    missing_targets=
    for target in $required_targets; do
        if printf '%s\n' "$installed_targets" | grep -qx "$target"; then
            ok "Rust target $target installed"
        else
            missing_targets="$missing_targets $target"
        fi
    done
    if [ -n "$missing_targets" ]; then
        fail "missing Rust target(s):$missing_targets; install with: rustup target add$missing_targets"
    fi
fi

section 'Project and build configuration'
if [ -f package.json ] && [ -f src-tauri/tauri.conf.json ]; then
    ok "repository files present (target: $build_target)"
else
    fail 'package.json or src-tauri/tauri.conf.json is missing; run this script from the repository checkout'
fi

if [ -n "$API_ORIGIN" ]; then
    if valid_api_origin "$API_ORIGIN"; then
        ok "VITE_API_ORIGIN=$API_ORIGIN"
    else
        fail "invalid --api-origin '$API_ORIGIN'; use a bare http(s) origin such as https://hrt.example.com"
    fi
else
    warn 'VITE_API_ORIGIN is not set; local-first features work, but sign-in/cloud backup/share links need a server (pass --api-origin https://your.server)'
fi

printf '\nPreflight: %s missing or invalid item(s), %s warning(s).\n' "$FAILS" "$WARNINGS"
if [ "$FAILS" -gt 0 ]; then
    printf 'Preflight failed. Fix the [fail] items above and rerun ./package-macos.sh.\n' >&2
    exit 1
fi

if [ "$CHECK_ONLY" -eq 1 ]; then
    printf 'Preflight passed. Environment is ready to build a macOS DMG.\n'
    exit 0
fi

if [ "$SKIP_INSTALL" -eq 0 ]; then
    printf '\nInstalling Node dependencies with npm ci...\n'
    if [ -f package-lock.json ]; then
        npm ci
    else
        npm install
    fi
fi

printf '\nBuilding %s DMG...\n' "$build_target"
VITE_API_ORIGIN="$API_ORIGIN" npm run tauri:build -- --target "$build_target"

dmg_dir="src-tauri/target/$build_target/release/bundle/dmg"
dmg_count=0
for dmg in "$dmg_dir"/*.dmg; do
    [ -f "$dmg" ] || continue
    dmg_count=$((dmg_count + 1))
    printf 'DMG: %s\n' "$dmg"
done
if [ "$dmg_count" -eq 0 ]; then
    printf 'Error: no .dmg was produced under %s; check the build output above.\n' "$dmg_dir" >&2
    exit 1
fi

cat <<'EOF'

Done. Open the .dmg and drag the app into /Applications.
This build is ad-hoc signed unless Apple signing variables are configured, so
macOS Gatekeeper may block the first launch. Open it once, then allow it in
System Settings -> Privacy & Security -> Open Anyway, or run:
  xattr -dr com.apple.quarantine "/Applications/Oyama's HRT Tracker.app"
EOF
