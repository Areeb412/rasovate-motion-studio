#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../.."
source .toolchain/env.sh
taskset -c 0,1 npx tsx scripts/b3_evidence.ts "$@"
.venv-cutout/bin/python -I scripts/dev/make_side_by_side.py \
  out/b3_stills \
  "/mnt/d/Rasovate Setup/AI-Content-System/Research_Architecture_2026-11-28/references_2026-11-30" \
  "/mnt/d/Rasovate Setup/AI-Content-System/Research_Architecture_2026-11-28/evidence_2026-12-06"
