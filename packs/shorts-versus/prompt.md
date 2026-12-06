# Style Prompt: Shorts: Versus Split (`shorts-versus` v1.0.0)

Use this style card when planning or building Remotion scenes in Motion Studio.

## What it suits
Head-to-head comparison Shorts (#42 Versus Split) with grounded side-by-side metrics and deterministic tallies.

## The look
- Palette: bg `#0F172A` / bg2 `#1E293B`, ink `#F8FAFC`, muted `#CBD5E1`, accent `#F97316` (text `#FDE047`), accent2 `#3B82F6`, surface `#1E293B`, soft `#431407` / `#172554`
- Typography: display `Anton` (66px / hook 82px, weight 800, uppercase=true), body `Inter`, emphasis `Space Grotesk` (italic=false, useEmphasisFont=false, underline=false), mono `JetBrains Mono`
- Surface & geometry: radius 22px, stroke 0px, texture `none`, decor=false, shadow `0 16px 34px rgba(0,0,0,0.38)`
- Layouts: shorts-top, hook-center, hero-top
- Parts (7): versus-split, compare-split, bar-chart, stat, icon-cards, hero-image, media
- Image prompt lock (when image_gen is on, no text): high-contrast split-screen comparison backdrop in coral vermilion and royal blue, clean flat badges, no text

## How it moves
- Entry: `pop` · spring damping 14, stiffness 220, mass 0.7
- Transitions: cut, push-left (6 frames) · stagger 3 frames · camera push 0 · bounce moments <= 1

## Never
- no crossfades or dissolves
- no particles
- no camera shake
- no lens flares
- no glowing grid floors
- no text in corners
- no neon glows
- Never fabricate comparison stats or final scores; compute the tally strictly from supplied row winners.

## Rules
- Grounded text only: every word on screen must come from the script, brand kit, or structured data.
- Keep important content inside safe zones (clear of caption band and platform UI).
- Deterministic Remotion frames: seeded randomness only, no network calls, local OFL fonts.
