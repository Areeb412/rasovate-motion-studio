# Motion Studio: MCP tools, REST API, CLI

One domain layer (`src/service.ts`) behind three surfaces; `tests/unit/surfaces.test.ts` checks every operation is on REST and MCP.

| Operation | MCP tool (Hermes) | REST | Does |
|---|---|---|---|
| create | `motion_create {job}` | `POST /jobs` | queue a job (engine_v1 `Job`: script, word_times, style_pack, brand_kit, platforms, profile draft/final, look) |
| status | `motion_status {job_id}` | `GET /jobs/:id` | stage, progress, per-stage times/errors, result manifest |
| plan | `motion_get_plan {job_id}` | `GET /jobs/:id/plan` | beat plan + plan-critic verdict ("show me the scenes") |
| stills | `motion_stills {job_id}` | `GET /jobs/:id/stills[/<file>]` | contact-sheet stills, 3 per beat |
| cancel | `motion_cancel {job_id}` | `DELETE /jobs/:id` | remove from queue / stop |
| packs | `motion_list_packs` | `GET /packs` | style packs on this server |
| parts | `motion_list_parts {pack?, tag?}` | `GET /parts` | core parts + the client's approved library parts |
| health | `motion_health` | `GET /health` (no token) | renderer, packs, recorded Remotion licence status |
| cutaway | `motion_render_cutaway {job}` | `POST /cutaways` | 3-8 s inserts for a footage edit (`cutaway_slots`) |
| renderStills | `motion_render_stills {job_id, frames?}` | `POST /jobs/:id/stills` | native-resolution PNG stills |

B2b adds `motion_revise_beat`, `motion_undo`, `motion_history`, `motion_style_preview`, `motion_clone_style`, `motion_save_style_rule`, `motion_covers`; B6 adds still-mode tools.

## Run

```bash
source .toolchain/env.sh
npx tsx src/cli.ts mcp            # MCP on stdio (Hermes); in-process queue
MS_API_TOKEN=... npx tsx src/cli.ts serve   # REST on 127.0.0.1:7420 + BullMQ worker (Redis at MS_REDIS_URL)
npx tsx src/cli.ts run job.json   # one job, synchronous, prints the result manifest
```

## Output per job (`jobs/<client>/<job_id>/`)

`motion.mp4` (silent, exact frames), `beats.json` (final plan + frame ranges), `sfx_cues.json` (`{t, kind, gain_db, beat_id}`; the engine mixes), `qa.json` (every check with value/limit/first offending example), `stills/beat_NN_{a,b,c}.png`, `result.json` (status `done` | `needs_review`, usage: Codex runs, image calls, cache hits), `state.json` (checkpoints), `critic.json`.

## Rules the service enforces

- `profile: "final"` is refused unless `script_approved: true` (Hermes script-approval hand-off).
- Every plan passes the critic (grounding, pack parts/layouts, pacing, never-list, at most 2 3D beats) before rendering.
- Codex runs and image calls go through the usage ledger (idempotent keys, per-reel image cap); with `image_gen` off every pack still renders complete.
- Motion Studio never mixes audio or burns captions: the engine does voice, captions, SFX, music, loudness, QA and the single final encode.
