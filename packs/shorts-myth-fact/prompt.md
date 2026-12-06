# Style Prompt: Shorts: Myth or Fact (`shorts-myth-fact` v1.0.0)

Use this style card when planning or building Remotion scenes in Motion Studio.

## What it suits
Fact-check and debunk Shorts (#43 Myth or Fact) with crisp claim cards, slammed rubber stamps, and grounded explanations.

## The look
- Palette: bg `#ECEEF2` / bg2 `#E2E6EC`, ink `#0F172A`, muted `#475569`, accent `#B91C1C` (text `#B91C1C`), accent2 `#15803D`, surface `#FFFFFF`, soft `#FEE2E2` / `#DCFCE7`
- Typography: display `Space Grotesk` (66px / hook 82px, weight 800, uppercase=true), body `Inter`, emphasis `Space Grotesk` (italic=false, useEmphasisFont=false, underline=false), mono `JetBrains Mono`
- Surface & geometry: radius 24px, stroke 0px, texture `none`, decor=false, shadow `0 16px 36px rgba(15,23,42,0.12)`
- Layouts: shorts-top, hook-center, hero-top
- Parts (7): myth-or-fact, compare-split, badge-stamp, stat, icon-cards, hero-image, media
- Image prompt lock (when image_gen is on, no text): clean minimalist debunk card on pale cool grey studio paper, subtle soft drop shadow, crimson and emerald accents, no text

## How it moves
- Entry: `pop` · spring damping 12, stiffness 240, mass 0.7
- Transitions: cut, slide-up (6 frames) · stagger 3 frames · camera push 0 · bounce moments <= 1

## Never
- no crossfades or dissolves
- no particles
- no camera shake
- no lens flares
- no glowing grid floors
- no text in corners
- no neon glows
- Never invent verdicts or unsupported stats; render only the verified claim, verdict, and explanation.

## Rules
- Grounded text only: every word on screen must come from the script, brand kit, or structured data.
- Keep important content inside safe zones (clear of caption band and platform UI).
- Deterministic Remotion frames: seeded randomness only, no network calls, local OFL fonts.
