#!/usr/bin/env bash
# Render B4 Shorts format stills and assemble side-by-side PNGs against sheets 3, 4, 6.
set -euo pipefail
cd "$(dirname "$0")/../.."
. .toolchain/env.sh
npx tsx scripts/b4_evidence.ts "$@"
.venv-cutout/bin/python -I scripts/dev/make_b4_side_by_side.py \
  out/b4_stills \
  "/mnt/d/Rasovate Setup/AI-Content-System/Research_Architecture_2026-11-28/references_2026-11-30" \
  "/mnt/d/Rasovate Setup/AI-Content-System/Research_Architecture_2026-11-28/evidence_2026-12-06"
