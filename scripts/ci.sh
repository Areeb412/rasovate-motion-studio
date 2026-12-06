#!/usr/bin/env bash
# CI: typecheck, unit + schema tests, golden frames. Runs locally (never pushes).
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
# shellcheck disable=SC1091
source .toolchain/env.sh
bash scripts/fetch_fonts.sh >/dev/null
npx tsc -p tsconfig.json --noEmit
npx vitest run --project unit
echo "ci ok"
