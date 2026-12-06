# Style Prompt: Shadow Puppets (`shadow-puppets` v1.0.0)

Use this style card when planning or building Remotion scenes in Motion Studio.

## What it suits
Fable, allegory, and dramatic storytelling reels (#58 Shadow Puppets) with original jointed silhouette puppets.

## The look
- Palette: bg `#29150A` / bg2 `#3D1F0D`, ink `#FEF3C7`, muted `#FCD34D`, accent `#F59E0B` (text `#FDE68A`), accent2 `#DC2626`, surface `#1C0E06`, soft `#451A03` / `#7F1D1D`
- Typography: display `Instrument Serif` (70px / hook 86px, weight 700, uppercase=false), body `Inter`, emphasis `Instrument Serif` (italic=true, useEmphasisFont=false, underline=false), mono `JetBrains Mono`
- Surface & geometry: radius 22px, stroke 2px, texture `paper`, decor=false, shadow `0 18px 36px rgba(0,0,0,0.45)`
- Layouts: shorts-top, hook-center, hero-top
- Parts (8): shadow-puppets, presenter-stage, steps, timeline, stat, icon-cards, hero-image, media
- Image prompt lock (when image_gen is on, no text): warm backlit amber shadow puppet theatre paper screen with crimson curtains and black jointed silhouette puppets, no text

## How it moves
- Entry: `rise` · spring damping 18, stiffness 160, mass 0.9
- Transitions: cut, wipe-up (7 frames) · stagger 4 frames · camera push 0 · bounce moments <= 1

## Never
- no crossfades or dissolves
- no particles
- no camera shake
- no lens flares
- no glowing grid floors
- no text in corners
- no neon glows
- Never use copyrighted characters; draw original jointed silhouettes on visible puppet rods.

## Rules
- Grounded text only: every word on screen must come from the script, brand kit, or structured data.
- Keep important content inside safe zones (clear of caption band and platform UI).
- Deterministic Remotion frames: seeded randomness only, no network calls, local OFL fonts.
