#!/usr/bin/env bash
# B1 gate measurements: every spike composition rendered on 2 pinned cores under a 2.5 GB cap.
# Results: out/b1/results.jsonl (one JSON per run: render timings from spike.ts + wall/peak RAM from measure.sh).
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
. .toolchain/env.sh
OUT="${OUT:-out/b1}"; mkdir -p "$OUT"
CORES="${CORES:-0,1}"; MEM="${MEM:-2560M}"
RUNS="${RUNS:-Spike15s:1 Spike15s:2 SpikeFlat:1 SpikeBlueprint:1 Spike3D:1 Spike15s:1:draft}"
echo "{\"start\":\"$(date -Is)\",\"loadavg\":\"$(cut -d' ' -f1-3 /proc/loadavg)\",\"cores\":\"$CORES\",\"mem\":\"$MEM\"}" >> "$OUT/results.jsonl"
for spec in $RUNS; do
  IFS=: read -r comp conc mode <<<"$spec"; mode="${mode:-final}"
  log="$OUT/${comp}_c${conc}_${mode}.log"
  if [[ "$mode" == "draft" ]]; then extra=(--profile draft); else extra=(--profile final --scale "$mode"); [[ "$mode" == "final" ]] && extra=(--profile final); fi
  scripts/measure.sh --cores "$CORES" --mem "$MEM" -- npx tsx scripts/spike.ts --comp "$comp" --concurrency "$conc" "${extra[@]}" --out "$OUT" >"$log.json" 2>"$log"
  m=$(grep -E '^\{"cores"' "$log" | tail -1)
  r=$(python3 -c "import json,sys; d=json.load(open(sys.argv[1])); print(json.dumps({'prepare_ms':d['prepare_ms'], **d['results'][0]}))" "$log.json" 2>/dev/null || echo '{"error":"render failed"}')
  echo "{\"run\":\"$spec\",\"measure\":$m,\"render\":$r,\"loadavg_after\":\"$(cut -d' ' -f1-3 /proc/loadavg)\"}" | tee -a "$OUT/results.jsonl"
done
