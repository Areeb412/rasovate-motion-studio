#!/usr/bin/env bash
# Before/after profile: committed (HEAD) spike beats vs working-tree beats, same machine state, 2 pinned cores.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../.."
. .toolchain/env.sh
mkdir -p out/prof src/remotion/spike_base
for f in FlatBeat BlueprintBeat GlossyBeat3D zones; do
  ext=tsx; [[ $f == zones ]] && ext=ts
  git show "HEAD:src/remotion/spike/$f.$ext" > "src/remotion/spike_base/$f.$ext"
done
sed 's#/spike/#/spike_base/#g' scripts/dev/min/prof.tsx > scripts/dev/min/prof_base.tsx
echo "{\"start\":\"$(date -Is)\",\"loadavg\":\"$(cut -d' ' -f1-3 /proc/loadavg)\"}" >> out/prof/results.jsonl
PROF_LABEL=before taskset -c 0,1 npx tsx scripts/dev/profile.ts scripts/dev/min/prof_base.tsx Bare,Flat,Blueprint,Glossy 60 119 1 >/dev/null 2>out/prof/before.err
PROF_LABEL=after taskset -c 0,1 npx tsx scripts/dev/profile.ts scripts/dev/min/prof.tsx Bare,Flat,Blueprint,Glossy 60 119 1 >/dev/null 2>out/prof/after.err
PROF_LABEL=after-c2 taskset -c 0,1 npx tsx scripts/dev/profile.ts scripts/dev/min/prof.tsx Flat,Glossy 60 119 2 >/dev/null 2>out/prof/after2.err
echo "{\"end\":\"$(date -Is)\",\"loadavg\":\"$(cut -d' ' -f1-3 /proc/loadavg)\"}" >> out/prof/results.jsonl
rm -rf src/remotion/spike_base scripts/dev/min/prof_base.tsx
