#!/bin/sh
# Local only. Keep editor and collector origins fixed across both image changes.
set -eu
cd "$(dirname "$0")/.."
export PUBLIC_SITE_URL=https://openmermaid.test
export PUBLIC_EDITOR_ORIGIN=https://app.openmermaid.test
export PUBLIC_INDEX_SITE=true
export PUBLIC_TELEMETRY_MODE=aggregate
unset PUBLIC_ADSENSE_VERIFICATION PUBLIC_AD_PROVIDER PUBLIC_ADSENSE_CLIENT PUBLIC_ADSENSE_SLOT

scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT
trap 'exit 1' INT TERM
package_candidate() {
  pnpm build:release
  pnpm test:metadata
  pnpm test:independence
  sha256sum dist/openmermaid-artifact-manifest.json
  docker build --network=none --iidfile "$scratch/$PUBLIC_AD_MODE.iid" .
}

export PUBLIC_AD_MODE=off
package_candidate
control=$(sha256sum dist/openmermaid-artifact-manifest.json | cut -d ' ' -f1)
export PUBLIC_AD_MODE=agency
export PUBLIC_AD_PROVIDER=google-adsense
export PUBLIC_ADSENSE_CLIENT=ca-pub-1234567890123456
export PUBLIC_ADSENSE_SLOT=1234567890
package_candidate
candidate=$(sha256sum dist/openmermaid-artifact-manifest.json | cut -d ' ' -f1)
sh scripts/rehearse-advertising.sh "$(cat "$scratch/off.iid")" "$(cat "$scratch/agency.iid")" \
  "$control" "$candidate"
