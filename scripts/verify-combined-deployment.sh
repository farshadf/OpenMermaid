#!/bin/sh
# Local only. Keep editor and collector origins fixed across both image changes.
set -eu
cd "$(dirname "$0")/.."
export PUBLIC_SITE_URL=https://openmermaid.test
export PUBLIC_EDITOR_ORIGIN=https://app.openmermaid.test
export PUBLIC_INDEX_SITE=true
export PUBLIC_TELEMETRY_MODE=${1:-aggregate}
case "$PUBLIC_TELEMETRY_MODE" in
  off|aggregate) ;;
  *) echo "Expected off or aggregate" >&2; exit 1 ;;
esac
unset PUBLIC_ADSENSE_VERIFICATION PUBLIC_AD_PROVIDER PUBLIC_ADSENSE_CLIENT PUBLIC_ADSENSE_SLOT

mkdir -p reports/advertising
evidence=$(mktemp -d "reports/advertising/$PUBLIC_TELEMETRY_MODE.XXXXXXXX")
echo "Local simulation evidence: $evidence"
git rev-parse HEAD > "$evidence/revision.txt"
sha256sum pnpm-lock.yaml ops/caddy/openmermaid*.caddy > "$evidence/inputs.sha256"
browser_checks() {
  PLAYWRIGHT_HTML_OUTPUT_DIR="$PWD/$evidence/$PUBLIC_AD_MODE-browser" \
    pnpm exec playwright test advertising -c playwright.advertising.config.ts "$@"
}
retain_manifest() {
  cp dist/openmermaid-artifact-manifest.json "$evidence/$PUBLIC_AD_MODE.manifest.json"
}
package_candidate() {
  pnpm build:release
  pnpm test:metadata
  pnpm test:independence
  retain_manifest
  if [ "$PUBLIC_TELEMETRY_MODE" = off ]; then
    if [ "$PUBLIC_AD_MODE" = agency ]; then
      node scripts/test-advertising-mutations.mjs
      browser_checks
    else
      browser_checks --project=chromium
    fi
  fi
  pnpm test:artifact
  sha256sum dist/openmermaid-artifact-manifest.json
  docker build --network=none --iidfile "$evidence/$PUBLIC_AD_MODE.iid" .
}

if [ "$PUBLIC_TELEMETRY_MODE" = off ]; then
  (
    export PUBLIC_AD_MODE=placeholder PUBLIC_INDEX_SITE=false
    unset PUBLIC_EDITOR_ORIGIN PUBLIC_SITE_URL
    pnpm build
    pnpm test:metadata
    retain_manifest
    browser_checks --project=chromium
  )
  export PUBLIC_ADSENSE_VERIFICATION=ca-pub-1234567890123456
fi
export PUBLIC_AD_MODE=off
package_candidate
if [ "$PUBLIC_TELEMETRY_MODE" = off ]; then
  cp -R dist "$evidence/control"
fi
control=$(sha256sum dist/openmermaid-artifact-manifest.json | cut -d ' ' -f1)
unset PUBLIC_ADSENSE_VERIFICATION
export PUBLIC_AD_MODE=agency
export PUBLIC_AD_PROVIDER=google-adsense
export PUBLIC_ADSENSE_CLIENT=ca-pub-1234567890123456
export PUBLIC_ADSENSE_SLOT=1234567890
package_candidate
if [ "$PUBLIC_TELEMETRY_MODE" = off ]; then
  node scripts/ad-baseline.mjs dist "$evidence/control"
  cp reports/ad-review/baseline.json "$evidence/"
fi
candidate=$(sha256sum dist/openmermaid-artifact-manifest.json | cut -d ' ' -f1)
sh scripts/rehearse-advertising.sh "$(cat "$evidence/off.iid")" "$(cat "$evidence/agency.iid")" \
  "$control" "$candidate"
sha256sum "$evidence"/*.manifest.json "$evidence"/*.iid > "$evidence/rollback-passed.sha256"
