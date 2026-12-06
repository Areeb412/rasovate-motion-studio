# Style Prompt: Bouncy (`bouncy` v1.0.0)

Use this style card when planning or building Remotion scenes in Motion Studio.

## What it suits
Upbeat creator tips, approachable explainers, listicles, and ReelFactory Bouncy / Marker Board / Crayon Science looks.

## The look
- Palette: bg `#FFF8EB` / bg2 `#FCEFD5`, ink `#1D1B2A`, muted `#5A556E`, accent `#FF5D5D` (text `#C42B2B`), accent2 `#0F9D7A`, surface `#FFFFFF`, soft `#FFE0C2` / `#D4F5EA`
- Typography: display `Fredoka` (84px / hook 108px, weight 700, uppercase=false), body `Fredoka`, emphasis `Caveat` (italic=false, useEmphasisFont=false, underline=true), mono `JetBrains Mono`
- Surface & geometry: radius 36px, stroke 4px, texture `dots`, decor=true, shadow `6px 6px 0 #1D1B2A`
- Layouts: hook-center, hero-top, list-top
- Parts (15): flow, compare-split, badge-stamp, icon-cards, notification, checklist, stat, steps, metric-grid, phone, browser, bar-chart, timeline, hero-image, media
- Image prompt lock (when image_gen is on, no text): playful bold flat cartoon object with thick dark ink outline on warm cream backdrop, coral and mint accents, no text, no logos

## How it moves
- Entry: `pop` · spring damping 11, stiffness 220, mass 0.65
- Transitions: slide-up, zoom-in, cut (7 frames) · stagger 3 frames · camera push 0.035 · bounce moments <= 2

## Never
- no crossfades or dissolves
- no particles
- no camera shake
- no lens flares
- no glowing grid floors
- no text in corners
- no neon glows
- Never use stiff linear slides or cold corporate palettes.

## Rules
- Grounded text only: every word on screen must come from the script, brand kit, or structured data.
- Keep important content inside safe zones (clear of caption band and platform UI).
- Deterministic Remotion frames: seeded randomness only, no network calls, local OFL fonts.
