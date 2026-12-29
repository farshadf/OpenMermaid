#!/bin/sh
# Disposable local rehearsal. Only exact local image IDs are accepted.
set -eu
cd "$(dirname "$0")/.."
scratch=$(mktemp -d)
edge=''
bootstrap=''
cleanup() {
  if [ -n "$edge" ]; then
    kill "$edge" 2>/dev/null || true
    wait "$edge" || true
  fi
  if [ -n "$bootstrap" ]; then docker rm "$bootstrap" >/dev/null; fi
  rm -rf -- "$scratch"
}
trap cleanup EXIT
trap 'exit 1' INT TERM
bootstrap=$(docker create --network none caddy:2.10.2-alpine@sha256:4c6e91c6ed0e2fa03efd5b44747b625fec79bc9cd06ac5235a779726618e530d)
docker cp "$bootstrap:/usr/bin/caddy" "$scratch/caddy"
export OPEN_MERMAID_SITE=https://openmermaid.test:18380
export OPEN_MERMAID_EDITOR_SITE=https://app.openmermaid.test:18380
export OPEN_MERMAID_EDITOR_ORIGIN=https://app.openmermaid.test
export OPEN_MERMAID_UPSTREAM=127.0.0.1:18381
export XDG_CONFIG_HOME="$scratch/config" XDG_DATA_HOME="$scratch/data"
"$scratch/caddy" run --config scripts/ad-rehearsal.caddy --adapter caddyfile &
edge=$!
node scripts/check-ad-rollback.mjs "$@"
kill -0 "$edge"
