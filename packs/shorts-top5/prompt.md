# Style Prompt: Shorts: Top 5 Countdown (`shorts-top5` v1.0.0)

Use this style card when planning or building Remotion scenes in Motion Studio.

## What it suits
Ranked countdown Shorts (#39 Top 5 Countdown) with grounded rankings, metrics, and locations.

## The look
- Palette: bg `#0C1324` / bg2 `#111B33`, ink `#F8FAFC`, muted `#94A3B8`, accent `#FBBF24` (text `#FDE047`), accent2 `#38BDF8`, surface `#162038`, soft `#1E2D4D` / `#172554`
- Typography: display `Anton` (68px / hook 86px, weight 800, uppercase=true), body `Inter`, emphasis `Space Grotesk` (italic=false, useEmphasisFont=false, underline=false), mono `JetBrains Mono`
- Surface & geometry: radius 24px, stroke 0px, texture `none`, decor=true, shadow `0 18px 36px rgba(0,0,0,0.45)`
- Layouts: shorts-top, hook-center, hero-top
- Parts (8): top5-countdown, stat, bar-chart, checklist, badge-stamp, icon-cards, hero-image, media
- Image prompt lock (when image_gen is on, no text): midnight navy editorial ranking card illustration with gold highlights, clean geometric silhouettes, no text

## How it moves
- Entry: `pop` · spring damping 14, stiffness 210, mass 0.75
- Transitions: cut, slide-up (6 frames) · stagger 3 frames · camera push 0 · bounce moments <= 1

## Never
- no crossfades or dissolves
- no particles
- no camera shake
- no lens flares
- no glowing grid floors
- no text in corners
- no neon glows
- Never invent rankings, heights, or metrics; every rank and metric must come from structured input.

## Rules
- Grounded text only: every word on screen must come from the script, brand kit, or structured data.
- Keep important content inside safe zones (clear of caption band and platform UI).
- Deterministic Remotion frames: seeded randomness only, no network calls, local OFL fonts.
