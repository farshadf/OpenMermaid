#!/usr/bin/env sh
# Uses the real Caddy profiles, a disposable internal CA, and browser-only DNS.
set -eu
cd "$(dirname "$0")/.."
export PUBLIC_SITE_URL=https://public.openmermaid.test:18280
export PUBLIC_EDITOR_ORIGIN=https://editor.openmermaid.test:18280
export PUBLIC_AD_MODE=off PUBLIC_INDEX_SITE=false
unset PUBLIC_ADSENSE_VERIFICATION PUBLIC_AD_PROVIDER PUBLIC_ADSENSE_CLIENT PUBLIC_ADSENSE_SLOT
export PUBLIC_TELEMETRY_MODE=${PUBLIC_TELEMETRY_MODE:-off}
case "$PUBLIC_TELEMETRY_MODE" in
  aggregate) profile=openmermaid-telemetry ;;
  off) profile=openmermaid ;;
  *) exit 1 ;;
esac
if [ "${OPEN_MERMAID_REUSE_SPLIT_BUILD:-false}" != true ]; then
  pnpm build
fi
pnpm test:metadata
pnpm test:independence
sha256sum dist/openmermaid-artifact-manifest.json

scratch=$(mktemp -d)
edge=''
collector=''
bootstrap=''
cleanup() {
  if [ -n "$edge" ]; then
    kill "$edge" 2>/dev/null || true
    wait "$edge" || true
  fi
  if [ -n "$collector" ]; then
    kill "$collector" 2>/dev/null || true
    wait "$collector" || true
  fi
  if [ -n "$bootstrap" ]; then docker rm "$bootstrap" >/dev/null; fi
  rm -rf -- "$scratch"
}
trap cleanup EXIT
trap 'exit 1' INT TERM
caddy=${OPEN_MERMAID_TEST_CADDY:-}
if [ -z "$caddy" ]; then
  bootstrap=$(docker create --network none caddy:2.10.2-alpine@sha256:4c6e91c6ed0e2fa03efd5b44747b625fec79bc9cd06ac5235a779726618e530d)
  caddy="$scratch/caddy"
  docker cp "$bootstrap:/usr/bin/caddy" "$caddy"
fi
export OPEN_MERMAID_SITE="$PUBLIC_SITE_URL" OPEN_MERMAID_EDITOR_SITE="$PUBLIC_EDITOR_ORIGIN"
export OPEN_MERMAID_EDITOR_ORIGIN="$PUBLIC_EDITOR_ORIGIN" OPEN_MERMAID_EDITOR_REDIRECT=308
export OPEN_MERMAID_UPSTREAM=127.0.0.1:18281 OPEN_MERMAID_TELEMETRY_UPSTREAM=127.0.0.1:18282
export OPEN_MERMAID_TEST_PROFILE="$PWD/ops/caddy/$profile.caddy"
export XDG_CONFIG_HOME="$scratch/config" XDG_DATA_HOME="$scratch/data"
if [ "$PUBLIC_TELEMETRY_MODE" = aggregate ]; then
  node --input-type=module - <<'NODE' &
import { TelemetryCollector, loadCollectorConfig } from './services/telemetry/src/server.ts';
const collector = new TelemetryCollector(loadCollectorConfig({
  OPEN_MERMAID_TELEMETRY_ORIGIN: process.env.PUBLIC_EDITOR_ORIGIN,
  OPEN_MERMAID_TELEMETRY_DATABASE_PATH: ':memory:',
}));
await collector.listen(18282, '127.0.0.1');
process.once('SIGTERM', () => void collector.close());
NODE
  collector=$!
  attempt=0
  until curl -sf --noproxy '*' http://127.0.0.1:18282/healthz >/dev/null; do
    kill -0 "$collector"
    attempt=$((attempt+1))
    if [ "$attempt" -gt 30 ]; then exit 1; fi
    sleep 1
  done
  kill -0 "$collector"
fi
"$caddy" run --config scripts/split-test.caddy --adapter caddyfile &
edge=$!
attempt=0
until curl -ksSf --noproxy '*' --resolve public.openmermaid.test:18280:127.0.0.1 "$PUBLIC_SITE_URL/healthz" >/dev/null; do
  kill -0 "$edge"
  attempt=$((attempt+1))
  if [ "$attempt" -gt 20 ]; then exit 1; fi
  sleep 1
done
kill -0 "$edge"
status() {
  expected=$1
  host=$2
  route=$3
  actual=$(curl -ksS --noproxy '*' --resolve "$host.openmermaid.test:18280:127.0.0.1" \
    -o "$scratch/response" -w '%{http_code}' "https://$host.openmermaid.test:18280$route")
  if [ "$actual" != "$expected" ]; then
    echo "$host $route: expected $expected, got $actual" >&2
    exit 1
  fi
}
for path in /guides/flowcharts/ /templates/gantt-starter/ /examples/templates/gantt-starter.svg; do
  status 200 public "$path"
  status 404 editor "$path"
done
runtime=$(rg -o '/renderer/assets/runtime[.][a-f0-9]{64}[.]js' dist/renderer/index.html)
test -n "$runtime"
for path in /renderer/ "$runtime" /renderer/index.html; do
  status 404 public "$path"
  status 200 editor "$path"
done
for path in /ads.txt /openmermaid-advertising-manifest.json; do
  status 404 public "$path"
  status 404 editor "$path"
done
status 404 editor /api/telemetry/v1/template-counts
status 404 public /api/telemetry/v1/template-uses
if [ "$PUBLIC_TELEMETRY_MODE" = aggregate ]; then
  status 200 public /api/telemetry/v1/template-counts
  status 405 editor /api/telemetry/v1/template-uses
  denied=$(curl -ksS --noproxy '*' --resolve editor.openmermaid.test:18280:127.0.0.1 \
    -H "Origin: $PUBLIC_SITE_URL" -H 'Content-Type: application/json' \
    -H 'X-OpenMermaid-Telemetry-Version: 1' --data '{}' -o "$scratch/denied" \
    -w '%{http_code}' "$PUBLIC_EDITOR_ORIGIN/api/telemetry/v1/template-uses")
  test "$denied" = 403
else
  status 404 public /api/telemetry/v1/template-counts
  status 404 editor /api/telemetry/v1/template-uses
fi
example=$(find dist/editor-examples -name '*.svg' | head -n 1)
test -n "$example"
status 200 editor "${example#dist}"
cmp "$example" "$scratch/response"
status 404 editor /editor-examples/untrusted.svg
node scripts/check-deployed-browser.mjs --split
