# Style Prompt: Flat Illustrated (`flat-illustrated` v1.0.0)

Use this style card when planning or building Remotion scenes in Motion Studio.

## What it suits
Friendly explainers, product walk-throughs, educational stories, and ReelFactory promo / #07 Pop Info / Storybook illustrated looks.

## The look
- Palette: bg `#F7F4EE` / bg2 `#EFEAE0`, ink `#1C2140`, muted `#5F647D`, accent `#FF6A55` (text `#C93822`), accent2 `#2E5BFF`, surface `#FFFFFF`, soft `#DCE5FF` / `#FFE1DB`
- Typography: display `Inter` (86px / hook 110px, weight 800, uppercase=false), body `Inter`, emphasis `Instrument Serif` (italic=true, useEmphasisFont=true, underline=false), mono `JetBrains Mono`
- Surface & geometry: radius 32px, stroke 0px, texture `none`, decor=true, shadow `0 12px 26px rgba(28,33,64,0.10)`
- Layouts: hook-center, hero-top, list-top
- Parts (15): flat-scene, compare-split, icon-cards, stat, steps, checklist, phone, browser, notification, metric-grid, flow, timeline, badge-stamp, hero-image, media
- Image prompt lock (when image_gen is on, no text): flat vector editorial illustration, warm ivory background, royal blue and coral accents, crisp clean shapes, no text, no logos

## How it moves
- Entry: `rise` · spring damping 15, stiffness 165, mass 0.7
- Transitions: slide-up, wipe-up, cut, push-left (8 frames) · stagger 4 frames · camera push 0.035 · bounce moments <= 1

## Never
- no crossfades or dissolves
- no particles
- no camera shake
- no lens flares
- no glowing grid floors
- no text in corners
- no neon glows
- Never clutter more than one hero focal point per beat.

## Rules
- Grounded text only: every word on screen must come from the script, brand kit, or structured data.
- Keep important content inside safe zones (clear of caption band and platform UI).
- Deterministic Remotion frames: seeded randomness only, no network calls, local OFL fonts.
