#!/usr/bin/env bash
# Production-scale smoke harness for the rc9 PQ migration work.
#
# All state stays under $SMOKE_DIR (default /tmp/opencode/hrt-pq-smoke).
# It never touches the real .wrangler state and never reads real user data.
#
# Usage:
#   scripts/pq-smoke/run.sh reset   # fresh D1, migrate, seed, check, query plans
#   scripts/pq-smoke/run.sh check   # re-check counts/bytes in the current D1
#   scripts/pq-smoke/run.sh plan    # print hot-query plans
#   scripts/pq-smoke/run.sh dev     # build if needed and start wrangler on :8788
#   scripts/pq-smoke/run.sh         # reset when empty, then dev
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"
SMOKE_DIR="${SMOKE_DIR:-/tmp/opencode/hrt-pq-smoke}"
STATE_DIR="$SMOKE_DIR/wrangler-state"
PORT="${PORT:-8788}"
export NODE_NO_WARNINGS=1

mkdir -p "$SMOKE_DIR/report"

db_path() {
    find "$STATE_DIR/v3/d1/miniflare-D1DatabaseObject" -maxdepth 1 -name '*.sqlite' ! -name 'metadata.sqlite' | head -n 1
}

ensure_dev_vars() {
    if [[ ! -f "$ROOT/.dev.vars" ]]; then
        cat > "$ROOT/.dev.vars" <<EOF
JWT_SECRET=$(openssl rand -base64 48 | tr -d '\n')
ADMIN_USERNAME=admin
ADMIN_PASSWORD=Smoke-Admin-Password-123!
TRUSTED_IP_SOURCE=none
HRT_RAW_ENABLED=1
HRT_SERVICE_TOKEN=smoke-service-token-0123456789
HRT_IP_KEY=BwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwc=
EOF
        chmod 600 "$ROOT/.dev.vars"
    fi
}

migrate() {
    npx wrangler d1 migrations apply hrt-tracker-prod \
        --local --persist-to "$STATE_DIR" >"$SMOKE_DIR/migrate.log" 2>&1
}

seed() {
    local db
    db="$(db_path)"
    [[ -n "$db" ]] || { echo "no D1 database under $STATE_DIR" >&2; exit 1; }
    echo "$db" > "$SMOKE_DIR/db-path.txt"
    node "$ROOT/scripts/pq-smoke/seed-production-scale.mjs" "$db"
}

check() {
    local db
    db="$(cat "$SMOKE_DIR/db-path.txt" 2>/dev/null || db_path)"
    [[ -n "$db" ]] || { echo "no D1 database under $STATE_DIR" >&2; exit 1; }
    node "$ROOT/scripts/pq-smoke/check-d1.mjs" "$db" | tee "$SMOKE_DIR/report/check.json"
}

plan() {
    local db
    db="$(cat "$SMOKE_DIR/db-path.txt" 2>/dev/null || db_path)"
    sqlite3 "$db" < "$ROOT/scripts/pq-smoke/query-plan.sql" | tee "$SMOKE_DIR/report/query-plan.txt"
}

reset() {
    ensure_dev_vars
    rm -rf "$STATE_DIR"
    mkdir -p "$STATE_DIR"
    migrate
    seed
    check
    plan
}

dev() {
    ensure_dev_vars
    [[ -d "$ROOT/dist" ]] || npm run build
    npx wrangler dev --local --persist-to "$STATE_DIR" --port "$PORT"
}

case "${1:-}" in
    reset) reset ;;
    check) check ;;
    plan) plan ;;
    dev) dev ;;
    '')
        if [[ ! -f "$SMOKE_DIR/db-path.txt" ]]; then reset; fi
        dev
        ;;
    *)
        echo "usage: $0 [reset|check|plan|dev]" >&2
        exit 2
        ;;
esac
