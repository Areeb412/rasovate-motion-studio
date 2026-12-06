#!/usr/bin/env bash
# B2 render check (run via scripts/dev/when_clear.sh): fresh 34 s fixture job on 2 pinned cores (2.5 GB cap),
# then the quick render check (reuses a cached beat from the 34 s render next to new ones: cross-render joins).
set -u
cd "$(dirname "${BASH_SOURCE[0]}")/../.."
. .toolchain/env.sh
rm -rf cache/beats jobs/fixture/fx_30s_flat out/quick
scripts/measure.sh --cores 0,1 --mem 2560M -- npx tsx src/cli.ts run contracts/engine_v1/fixtures/job_30s.json > out/b2_run6.json 2> out/b2_run6.log
echo "run rc=$?"
grep -E '^\{"cores' out/b2_run6.log
python3 scripts/dev/qa_fails.py jobs/fixture/fx_30s_flat/qa.json
taskset -c 0,1 npx tsx scripts/quick_render.ts > out/quick.log 2>&1
echo "quick rc=$?"
grep -E '^(pack|part):' out/quick.log | cut -c1-200
bash scripts/dev/dur_debug.sh 2>/dev/null | tail -4
echo DONE
