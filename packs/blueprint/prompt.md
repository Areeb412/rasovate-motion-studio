# Style Prompt: Blueprint (`blueprint` v1.0.0)

Use this style card when planning or building Remotion scenes in Motion Studio.

## What it suits
Technical breakdowns, system architectures, step-by-step engineering explainers, and ReelFactory Blueprint / #24 Blueprint / Pencil-to-Blueprint / Blue Grid looks.

## The look
- Palette: bg `#0D3B82` / bg2 `#0A2E66`, ink `#F2F7FF`, muted `#A9C6EB`, accent `#FFD23F` (text `#FFD23F`), accent2 `#7CC8FF`, surface `#124696`, soft `#1B54AD` / `#174B99`
- Typography: display `Space Grotesk` (82px / hook 102px, weight 700, uppercase=true), body `Inter`, emphasis `JetBrains Mono` (italic=false, useEmphasisFont=false, underline=true), mono `JetBrains Mono`
- Surface & geometry: radius 8px, stroke 2px, texture `grid`, decor=true, shadow `0 10px 24px rgba(4,16,42,0.35)`
- Layouts: hook-center, hero-top, list-top
- Parts (15): flow, compare-split, timeline, stat, steps, checklist, bar-chart, node-graph, equation, terminal, browser, metric-grid, icon-cards, hero-image, media
- Image prompt lock (when image_gen is on, no text): white technical blueprint line drawing on deep Prussian blue drafting paper, crisp schematic strokes, no text, no logos

## How it moves
- Entry: `rise` · spring damping 18, stiffness 170, mass 0.75
- Transitions: wipe-up, cut, slide-up (7 frames) · stagger 4 frames · camera push 0.025 · bounce moments <= 1

## Never
- no crossfades or dissolves
- no particles
- no camera shake
- no lens flares
- no glowing grid floors
- no text in corners
- no neon glows
- Never use organic soft blobs or cartoon bounces; keep linework crisp and grid-aligned.

## Rules
- Grounded text only: every word on screen must come from the script, brand kit, or structured data.
- Keep important content inside safe zones (clear of caption band and platform UI).
- Deterministic Remotion frames: seeded randomness only, no network calls, local OFL fonts.
