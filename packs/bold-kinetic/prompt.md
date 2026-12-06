# Style Prompt: Bold Kinetic (`bold-kinetic` v1.0.0)

Use this style card when planning or building Remotion scenes in Motion Studio.

## What it suits
Short hooks, punchy opinions, rapid-fire tips, high-retention promos, and Red Relief / Paint Comic kinetic typography looks.

## The look
- Palette: bg `#0A0A0E` / bg2 `#14141C`, ink `#FAF8F2`, muted `#A3A3B2`, accent `#FFE234` (text `#FFE234`), accent2 `#FF4D4D`, surface `#181822`, soft `#262417` / `#2E181B`
- Typography: display `Anton` (92px / hook 116px, weight 400, uppercase=true), body `Inter`, emphasis `Anton` (italic=false, useEmphasisFont=false, underline=true), mono `JetBrains Mono`
- Surface & geometry: radius 10px, stroke 4px, texture `none`, decor=true, shadow `10px 10px 0 #FF4D4D`
- Layouts: hook-center, hero-top, list-top
- Parts (15): badge-stamp, compare-split, stat, steps, checklist, bar-chart, metric-grid, notification, icon-cards, timeline, flow, phone, browser, hero-image, media
- Image prompt lock (when image_gen is on, no text): high-contrast graphic poster object on pitch black background, stark electric yellow and crimson highlights, no text, no logos

## How it moves
- Entry: `pop` · spring damping 14, stiffness 240, mass 0.6
- Transitions: cut, wipe-up, push-left (4 frames) · stagger 3 frames · camera push 0.045 · bounce moments <= 1

## Never
- no crossfades or dissolves
- no particles
- no camera shake
- no lens flares
- no glowing grid floors
- no text in corners
- no neon glows
- Never use slow drifts or soft pastel washes; every beat must hit with immediate contrast.

## Rules
- Grounded text only: every word on screen must come from the script, brand kit, or structured data.
- Keep important content inside safe zones (clear of caption band and platform UI).
- Deterministic Remotion frames: seeded randomness only, no network calls, local OFL fonts.
