# Style Prompt: Tech (`tech` v1.0.0)

Use this style card when planning or building Remotion scenes in Motion Studio.

## What it suits
Developer workflows, automation breakdowns, coding benchmarks, and ReelFactory Tech / #33 Terminal / #35 Math Canvas looks.

## The look
- Palette: bg `#080C10` / bg2 `#0F161E`, ink `#E8F4EC`, muted `#8FA3B0`, accent `#2AE87B` (text `#3AF58A`), accent2 `#38BDF8`, surface `#121B24`, soft `#142B22` / `#132536`
- Typography: display `JetBrains Mono` (76px / hook 94px, weight 700, uppercase=false), body `Inter`, emphasis `Space Grotesk` (italic=false, useEmphasisFont=true, underline=true), mono `JetBrains Mono`
- Surface & geometry: radius 12px, stroke 2px, texture `dots`, decor=true, shadow `0 10px 24px rgba(0,0,0,0.45)`
- Layouts: hook-center, hero-top, list-top
- Parts (15): terminal, bar-chart, flow, equation, node-graph, stat, steps, checklist, metric-grid, browser, timeline, notification, icon-cards, hero-image, media
- Image prompt lock (when image_gen is on, no text): crisp dark hardware and developer console illustration on charcoal obsidian background, phosphor green and sky blue highlights, no text, no logos

## How it moves
- Entry: `type` · spring damping 18, stiffness 200, mass 0.7
- Transitions: cut, wipe-up, push-left (6 frames) · stagger 3 frames · camera push 0.02 · bounce moments <= 1

## Never
- no crossfades or dissolves
- no particles
- no camera shake
- no lens flares
- no glowing grid floors
- no text in corners
- no neon glows
- Never use cursive or comic fonts; keep monospace discipline and clean console alignment.

## Rules
- Grounded text only: every word on screen must come from the script, brand kit, or structured data.
- Keep important content inside safe zones (clear of caption band and platform UI).
- Deterministic Remotion frames: seeded randomness only, no network calls, local OFL fonts.
