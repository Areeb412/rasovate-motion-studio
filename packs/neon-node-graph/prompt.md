# Style Prompt: Neon Node-Graph (`neon-node-graph` v1.0.0)

Use this style card when planning or building Remotion scenes in Motion Studio.

## What it suits
AI agents, multi-step automation workflows, Hinglish/Hindi & English tech explainers (Ref Reel 3 "6 AI agents" class).

## The look
- Palette: bg `#060813` / bg2 `#0C1024`, ink `#F4F7FF`, muted `#9BA8CC`, accent `#00E5FF` (text `#4CEEFF`), accent2 `#A855F7`, surface `#111732`, soft `#102A44` / `#24164A`
- Typography: display `Space Grotesk` (84px / hook 106px, weight 700, uppercase=false), body `Inter`, emphasis `Space Grotesk` (italic=false, useEmphasisFont=false, underline=true), mono `JetBrains Mono`
- Surface & geometry: radius 22px, stroke 1px, texture `dots`, decor=true, shadow `0 16px 36px rgba(0,229,255,0.18)`
- Layouts: hook-center, hero-top, list-top
- Parts (15): node-graph, flow, terminal, metric-grid, stat, steps, checklist, bar-chart, timeline, browser, notification, badge-stamp, icon-cards, hero-image, media
- Image prompt lock (when image_gen is on, no text): sleek dark glowing AI agent node icon with luminous cyan and electric purple edges on deep midnight background, no text, no logos

## How it moves
- Entry: `rise` · spring damping 15, stiffness 185, mass 0.68
- Transitions: zoom-in, wipe-up, cut (6 frames) · stagger 3 frames · camera push 0.045 · bounce moments <= 1

## Never
- no crossfades or dissolves
- no particles
- no camera shake
- no lens flares
- no glowing grid floors
- no text in corners
- Never let connectors cross over readable headline text; keep hub and satellite nodes balanced inside safe zones.

## Rules
- Grounded text only: every word on screen must come from the script, brand kit, or structured data.
- Keep important content inside safe zones (clear of caption band and platform UI).
- Deterministic Remotion frames: seeded randomness only, no network calls, local OFL fonts.
