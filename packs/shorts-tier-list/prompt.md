# Style Prompt: Shorts: Tier List (`shorts-tier-list` v1.0.0)

Use this style card when planning or building Remotion scenes in Motion Studio.

## What it suits
Opinion and benchmark S-to-D ranking Shorts (#40 Tier List) with explicitly assigned tiers.

## The look
- Palette: bg `#121318` / bg2 `#181A22`, ink `#F8FAFC`, muted `#94A3B8`, accent `#FF6B6B` (text `#FCA5A5`), accent2 `#FFB347`, surface `#1D202A`, soft `#2A2429` / `#242A36`
- Typography: display `Space Grotesk` (66px / hook 82px, weight 800, uppercase=true), body `Inter`, emphasis `Space Grotesk` (italic=false, useEmphasisFont=false, underline=false), mono `JetBrains Mono`
- Surface & geometry: radius 18px, stroke 2px, texture `none`, decor=false, shadow `0 12px 28px rgba(0,0,0,0.4)`
- Layouts: shorts-top, hook-center, hero-top
- Parts (7): tier-list, checklist, compare-split, stat, icon-cards, hero-image, media
- Image prompt lock (when image_gen is on, no text): dark charcoal tier-list board graphic with crisp colorful badge tabs, flat vector icons, no text

## How it moves
- Entry: `pop` · spring damping 16, stiffness 220, mass 0.7
- Transitions: cut, slide-up (6 frames) · stagger 3 frames · camera push 0 · bounce moments <= 1

## Never
- no crossfades or dissolves
- no particles
- no camera shake
- no lens flares
- no glowing grid floors
- no text in corners
- no neon glows
- Never auto-assign or randomize tiers; every item's S/A/B/C/D tier must be explicitly provided.

## Rules
- Grounded text only: every word on screen must come from the script, brand kit, or structured data.
- Keep important content inside safe zones (clear of caption band and platform UI).
- Deterministic Remotion frames: seeded randomness only, no network calls, local OFL fonts.
