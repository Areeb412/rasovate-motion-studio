# Style Prompt: Glossy 3D UI (`glossy-3d-ui` v1.0.0)

Use this style card when planning or building Remotion scenes in Motion Studio.

## What it suits
SaaS product launches, creator app promos, high-polish UI demos, and Ripping promo class / Frosted Glass UI / #15 Glass Icons looks.

## The look
- Palette: bg `#0B101B` / bg2 `#121A2C`, ink `#F5F8FF`, muted `#98A6C2`, accent `#28E082` (text `#3CF295`), accent2 `#5CA4FF`, surface `#172238`, soft `#1D3559` / `#143832`
- Typography: display `Inter` (86px / hook 110px, weight 800, uppercase=false), body `Inter`, emphasis `Instrument Serif` (italic=true, useEmphasisFont=true, underline=false), mono `JetBrains Mono`
- Surface & geometry: radius 32px, stroke 1px, texture `none`, decor=true, shadow `0 22px 44px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.22)`
- Layouts: hook-center, hero-top, list-top
- Parts (15): metric-grid, compare-split, browser, notification, phone, stat, steps, checklist, bar-chart, node-graph, timeline, icon-cards, flow, hero-image, media
- Image prompt lock (when image_gen is on, no text): glossy 3D beveled ceramic and frosted glass UI icon floating in soft studio lighting on dark slate background, emerald green highlight, no text, no logos

## How it moves
- Entry: `rise` · spring damping 16, stiffness 170, mass 0.72
- Transitions: wipe-up, slide-up, zoom-in, cut (7 frames) · stagger 4 frames · camera push 0.04 · bounce moments <= 1

## Never
- no crossfades or dissolves
- no particles
- no camera shake
- no lens flares
- no glowing grid floors
- no text in corners
- no neon glows
- Never use flat unshaded boxes or rough hand-drawn lines; keep specular polish and clean studio depth.

## Rules
- Grounded text only: every word on screen must come from the script, brand kit, or structured data.
- Keep important content inside safe zones (clear of caption band and platform UI).
- Deterministic Remotion frames: seeded randomness only, no network calls, local OFL fonts.
