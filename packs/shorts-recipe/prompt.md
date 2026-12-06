# Style Prompt: Shorts: Recipe Steps (`shorts-recipe` v1.0.0)

Use this style card when planning or building Remotion scenes in Motion Studio.

## What it suits
Step-by-step cooking and process Shorts (#44 Recipe Steps) with real ingredients and exact countdown timers.

## The look
- Palette: bg `#6B3F19` / bg2 `#543012`, ink `#FFFBEB`, muted `#FDE68A`, accent `#FBBF24` (text `#FEF08A`), accent2 `#22C55E`, surface `#1C1917`, soft `#78350F` / `#451A03`
- Typography: display `Space Grotesk` (66px / hook 80px, weight 800, uppercase=true), body `Inter`, emphasis `Space Grotesk` (italic=false, useEmphasisFont=false, underline=false), mono `JetBrains Mono`
- Surface & geometry: radius 24px, stroke 0px, texture `none`, decor=true, shadow `0 16px 34px rgba(0,0,0,0.36)`
- Layouts: shorts-top, hook-center, hero-top
- Parts (7): recipe-steps, steps, checklist, timeline, icon-cards, hero-image, media
- Image prompt lock (when image_gen is on, no text): top-down warm walnut wooden kitchen table flat-lay illustration with cast iron skillet and clean utensils, no text

## How it moves
- Entry: `rise` · spring damping 16, stiffness 190, mass 0.8
- Transitions: cut, slide-up (6 frames) · stagger 3 frames · camera push 0 · bounce moments <= 1

## Never
- no crossfades or dissolves
- no particles
- no camera shake
- no lens flares
- no glowing grid floors
- no text in corners
- no neon glows
- Never invent cooking times or ingredients; every duration and step must come from structured input.

## Rules
- Grounded text only: every word on screen must come from the script, brand kit, or structured data.
- Keep important content inside safe zones (clear of caption band and platform UI).
- Deterministic Remotion frames: seeded randomness only, no network calls, local OFL fonts.
