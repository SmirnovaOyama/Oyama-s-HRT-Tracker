#!/bin/sh
# One-command Docker Compose deployment entry point for Oyama's HRT Tracker.
#
# This root wrapper forwards to scripts/docker-install.sh. That script runs the
# read-only environment preflight (scripts/Dependency-Detection.sh) before it
# writes .env, prepares ./data, or starts any container. Use --check to run
# only the preflight.
set -eu

REPO_ROOT=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd -P)
INSTALLER="$REPO_ROOT/scripts/docker-install.sh"
CHECKER="$REPO_ROOT/scripts/Dependency-Detection.sh"

usage() {
    cat <<'EOF'
Usage: ./install.sh [options]

Deploy Oyama's HRT Tracker with Docker Compose from the repository root.
This wrapper forwards all deployment options to scripts/docker-install.sh.

Environment is checked first:
  ./install.sh --check       Run the read-only Docker prerequisite check only
  ./install.sh --check --json             Machine-readable preflight result
  ./install.sh --check --port 18787       Check a specific host port
  ./install.sh               Check, then ask: loopback, public domain, or LAN
  ./install.sh --yes         Check, then deploy to 127.0.0.1:8787 (loopback)
  ./install.sh --dry-run     Print the plan without writing files or starting containers

Deployment options (forwarded to scripts/docker-install.sh):
  --mode loopback|proxy|lan
  --domain NAME              Public hostname for proxy mode
  --public-port N            Public HTTPS port for proxy mode (default: 443)
  --port N                   Host port for the app (default: 8787)
  --proxy caddy|nginx|cloudflare|tailscale
  --yes, -y                  Do not prompt; use defaults or fail if a value is required
  --dry-run                  Print the plan without writing files or starting containers
  -h, --help                 Show this help and the underlying installer options

Requirements: Git, Docker Engine, and the Docker Compose v2 plugin. Docker is
not installed by this script. Node.js is not needed on the Docker path. The
preflight checks the app version and release tag, Docker, Compose, the daemon,
.env, ./data, and the port; an app version older than 1.5.2 fails the check,
and a checkout that is not a release tag gets a warning.

Examples:
  ./install.sh --check
  ./install.sh --yes
  ./install.sh --mode proxy --domain hrt.example.com --proxy caddy --yes
  ./install.sh --mode lan --port 18787 --yes

After a proxy-mode deploy, finish the printed reverse-proxy configuration. The
script does not edit Caddy or nginx configuration for you.

Docs:
  docs/DEPLOYMENT.md        Deployment overview
  docs/PACKAGING.md         Build desktop installers (DMG, MSI/EXE, AppImage/deb/rpm, APK)
EOF
}

die() {
    printf 'Error: %s\n' "$*" >&2
    exit 1
}

case ${1:-} in
    -h|--help)
        usage
        printf '\n'
        [ -f "$INSTALLER" ] || die "scripts/docker-install.sh is missing from this checkout"
        exec sh "$INSTALLER" --help
        ;;
    --check|check)
        shift
        [ -f "$CHECKER" ] || die "scripts/Dependency-Detection.sh is missing from this checkout"
        exec sh "$CHECKER" --docker "$@"
        ;;
esac

[ -f "$INSTALLER" ] || die "scripts/docker-install.sh is missing from this checkout"
[ -f "$CHECKER" ] || die "scripts/Dependency-Detection.sh is missing from this checkout"

exec sh "$INSTALLER" "$@"
