#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../.."
git add -A
if git diff --cached --name-only | grep -E 'node_modules/|^vendor/|^out/|\.onnx$|\.toolchain|\.venv|spike_base'; then echo "refusing: generated files staged" >&2; exit 1; fi
git commit -q -F - <<'MSG'
B1 (S4): spike render-cost fixes; 3 beats now 136 s for 15 s on 2 cores

Measured on 2 pinned cores, 2.5 GB cgroup cap, laptop i5-9400H under shared load:
flat 81 -> 29 s, blueprint 152 -> 30 s, 3D 232 -> 77 s per 5 s beat; full 15 s reel in
one pass 449-585 -> 230 s; 15 fps draft 99 s; peak RAM <= 1.7 GB; text edge rise 2 px.

- Blueprint: static grid layer moved by compositor transform; SVG text labels (no foreignObject)
- Flat: moving parts as compositor layers, transforms instead of layout, smaller shadow blurs
- 3D: plate drawn at 0.6 pixel ratio (text stays native), lighter shadow map and geometry
- Render layer: final (30 fps, CRF 16, x264 veryfast intermediate) and draft (15 fps, half size)
  profiles; default concurrency = cores - 1 (concurrency 2 was slower on 2 vCPU);
  browser close timeout (close() could hang); font loading retries (local network blips)
- Profiling tools: scripts/dev/profile.ts, prof_ab.sh (before/after on the same machine state)
- Golden frames refreshed for the intended visual changes; all renders deterministic

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
MSG
git log --oneline -3
