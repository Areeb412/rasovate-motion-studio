#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../.."
git add -A
git status --short | grep -E '^(A|M)' | grep -vE 'node_modules|vendor/|out/|\.onnx$' >/dev/null
if git diff --cached --name-only | grep -E 'node_modules/|^vendor/|^out/|\.onnx$|\.toolchain|\.venv'; then echo "refusing: generated files staged" >&2; exit 1; fi
git commit -q -F - <<'MSG'
B0: Motion Studio repo skeleton, pinned installer, licences, render layer, B1 spike harness

- install/install_motion_studio.sh: idempotent, pinned (Node 22.23.5 with SHA-256, npm exact pins,
  Remotion's Chrome for Testing + headless shell 158.0.8127.2, vendor repos at fixed commits,
  rembg 2.0.88 + onnxruntime 1.32.0 venv, BiRefNet-general-lite weights with SHA256SUMS,
  OFL fonts, Remotion licence status record for onboarding)
- LICENSES.md + NOTICE: every tool with kind, licence, pin, source and client condition
- src/render: one renderer interface, Remotion implementation (local @remotion/renderer,
  Chrome for Testing by default because the old headless shell deadlocks under WSL, launch retry)
- B1 spike: flat illustrated, blueprint and React Three Fiber beats + 15 s reel, word-timed headline
- scripts/measure.sh: 2 pinned cores + cgroup memory cap, peak RAM and CPU seconds
- tests: unit (word timing, grounding, Devanagari-safe tokens) and golden/determinism frames

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
MSG
git log --oneline -1
git show --stat HEAD | tail -3
