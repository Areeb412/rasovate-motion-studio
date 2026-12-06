# Style Prompt: Editorial Swiss (`editorial-swiss` v1.0.0)

Use this style card when planning or building Remotion scenes in Motion Studio.

## What it suits
Data facts, editorial commentary, essays, brand manifestos, and #34 Swiss Grid / Magazine Layout / Blue Editorial looks.

## The look
- Palette: bg `#F4F2EC` / bg2 `#E8E5DC`, ink `#111114`, muted `#55555E`, accent `#D62018` (text `#BD1B14`), accent2 `#1B4BE0`, surface `#FFFFFF`, soft `#E5E7F0` / `#FADAD8`
- Typography: display `Inter` (84px / hook 108px, weight 900, uppercase=true), body `Inter`, emphasis `Instrument Serif` (italic=true, useEmphasisFont=true, underline=false), mono `JetBrains Mono`
- Surface & geometry: radius 4px, stroke 2px, texture `paper`, decor=true, shadow `0 6px 14px rgba(17,17,20,0.08)`
- Layouts: hook-center, hero-top, list-top
- Parts (15): metric-grid, compare-split, bar-chart, isotype-grid, stat, timeline, checklist, steps, browser, badge-stamp, flow, equation, notification, hero-image, media
- Image prompt lock (when image_gen is on, no text): Swiss International Typographic Style geometric editorial graphic on warm off-white paper, signal red and cobalt blue blocks, no text, no logos

## How it moves
- Entry: `rise` · spring damping 20, stiffness 180, mass 0.8
- Transitions: cut, wipe-up, push-left (6 frames) · stagger 3 frames · camera push 0.02 · bounce moments <= 1

## Never
- no crossfades or dissolves
- no particles
- no camera shake
- no lens flares
- no glowing grid floors
- no text in corners
- no neon glows
- Never use bouncy cartoon springs or heavy drop shadows; keep strict Swiss grid precision.

## Rules
- Grounded text only: every word on screen must come from the script, brand kit, or structured data.
- Keep important content inside safe zones (clear of caption band and platform UI).
- Deterministic Remotion frames: seeded randomness only, no network calls, local OFL fonts.
