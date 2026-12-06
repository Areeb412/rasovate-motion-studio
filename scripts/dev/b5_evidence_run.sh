#!/usr/bin/env bash
# Render B5 3D, Character Story & Presenter stills and assemble side-by-sides against sheets 1, 7, 8, 9.
set -euo pipefail
cd "$(dirname "$0")/../.."
. .toolchain/env.sh
npx tsx scripts/b5_evidence.ts "$@"
.venv-cutout/bin/python -I scripts/dev/make_b5_side_by_side.py \
  out/b5_stills \
  "/mnt/d/Rasovate Setup/AI-Content-System/Research_Architecture_2026-11-28/references_2026-11-30" \
  "/mnt/d/Rasovate Setup/AI-Content-System/Research_Architecture_2026-11-28/evidence_2026-12-06"
