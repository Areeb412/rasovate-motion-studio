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
| revise | `motion_revise_beat {job_id, beat, note}` | `POST /jobs/:id/beats/:beat/notes` | revise one beat from a plain-language note, keep history, re-render changed beat only |
| undo | `motion_undo {job_id}` | `POST /jobs/:id/undo` | restore the previous beat-plan revision and re-render |
| history | `motion_history {job_id}` | `GET /jobs/:id/history` | list beat-plan revision history |
| stylePreview | `motion_style_preview {pack, sliders?, dna?}` | `POST /styles/preview` | compile bounded sliders into a pack variant and queue a 5 s preview |
| cloneStyle | `motion_clone_style {dna, pack?, sliders?}` | `POST /styles/clone` | compile a Reference Lab Style DNA into a pack variant (closeness 0.8) + 5 s preview |
| covers | `motion_build_covers {job_id}` | `POST /jobs/:id/covers` | render native hero-beat covers at 9:16, 4:5, 1:1 and 16:9 |
| repurpose | `motion_repurpose {job_id}` | `POST /jobs/:id/repurpose` | reel -> editable carousel draft (with origin link, ready for still-mode render) + covers |
| saveRule | `motion_save_rule {client_id, rule, source?}` | `POST /clients/:client/rules` | save a liked choice to the client brain (`style_rules.json` + `style_rules.md`) |
| rules | `motion_list_rules {client_id}` | `GET /clients/:client/rules` | list saved client brain style rules |
| renderCarousel | `motion_render_carousel {spec}` | `POST /stills/carousel` | render a multi-slide carousel (9 format grammars) as PNGs (`4:5`/`1:1`/`9:16`), LinkedIn PDF, contact sheet, optional per-slide MP4, and per-slide DOM QA |
| renderPost | `motion_render_post {spec}` | `POST /stills/post` | render a static single post (8 types: `quote`, `stat`, `tip`, `announcement`, `testimonial`, `before-after`, `event`, `offer`) with DOM QA |
| renderOffer | `motion_render_offer {spec}` | `POST /stills/offer` | render an animated offer / Black Friday post (7 types: `countdown`, `low-battery`, `spin-to-win`, `billboard`, `branded-bag`, `photo-pile`, `basket-fill`) as stills + MP4 + DOM QA |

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
