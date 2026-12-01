# Rasovate Motion Studio

Turns a timed script (voice.wav + word times from the video engine) into coded motion video, and renders the same designs as stills (carousels, posts, covers). Every scene is a React component rendered by Remotion on the client's own VPS.

- Spec: doc 29 (contracts, job flow, QA, lint) with the renderer layer swapped from HyperFrames to Remotion; plan: doc 30 phases S4–S9.
- Pairs with `rasovate-video-engine` through its public CLI / REST / MCP only. The engine owns voice, captions, SFX, music, loudness, final QA and the single final encode. Motion Studio outputs a silent `motion.mp4` + `beats.json` + `sfx_cues.json` + `qa.json` (+ stills).

## Install (idempotent, pinned)

```bash
MS_REMOTION_LICENCE=individual install/install_motion_studio.sh
source .toolchain/env.sh
```

`MS_REMOTION_LICENCE` records the client's Remotion licence status at onboarding (`individual`, `small-company` (≤ 3 employees), `company-licence`, or `unknown`). See `LICENSES.md`.

## Commands

| Command | What |
|---|---|
| `npm test` | unit, schema and golden-frame tests (Vitest) |
| `bash scripts/ci.sh` | fonts check + typecheck + tests |
| `npx tsx scripts/spike.ts --comp Spike15s --concurrency 2` | B1 spike render with timings |
| `scripts/measure.sh --cores 0,1 --mem 2560M -- <cmd>` | KVM 2 proxy: 2 pinned cores, 2.5 GB cap, peak RAM |

## Layout

```
src/remotion/      Remotion entry, compositions, parts (React)
src/render/        render layer interface + Remotion implementation
src/plan/          beat planner, zod schemas, word timing
src/api, src/mcp   job API (Fastify) and MCP server for Hermes
src/jobs           Redis queue, checkpoints, usage ledger
src/qa             DOM boxes, OCR, sharpness, timing, frames
contracts/engine_v1  zod schemas + exported JSON Schema + fixtures (engine contract)
packs/ parts/      style packs (card.md -> tokens/motion/never) and the part library
install/           client VPS installer (run by prompt 4)
fonts/ public/fonts  OFL fonts with SHA-256 sources
vendor/            pinned third-party skill/reference repos (fetched by the installer, not committed)
```

## Rules that hold everywhere

Deterministic renders (seeded randomness, no Date.now, no network at render time, local fonts, one pinned Chromium); live HTML text only, every word from the script/brand kit/arguments; Codex-written scene code is linted and runs only inside the render browser; no vendor code from ReelFactory, Ripping, Orion or VEOS.
