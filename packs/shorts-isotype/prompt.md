# Style Prompt: Shorts: Isotype (`shorts-isotype` v1.0.0)

Use this style card when planning or building Remotion scenes in Motion Studio.

## What it suits
Demographic ratios, survey findings, and pictogram statistic Shorts (#29 Isotype).

## The look
- Palette: bg `#F3F4F6` / bg2 `#E5E7EB`, ink `#0F172A`, muted `#475569`, accent `#DC2626` (text `#B91C1C`), accent2 `#64748B`, surface `#FFFFFF`, soft `#FEE2E2` / `#F1F5F9`
- Typography: display `Space Grotesk` (64px / hook 80px, weight 800, uppercase=true), body `Inter`, emphasis `Space Grotesk` (italic=false, useEmphasisFont=false, underline=false), mono `JetBrains Mono`
- Surface & geometry: radius 24px, stroke 0px, texture `none`, decor=false, shadow `0 14px 32px rgba(15,23,42,0.08)`
- Layouts: shorts-top, hook-center, hero-top
- Parts (7): isotype-stat, isotype-grid, bar-chart, stat, icon-cards, hero-image, media
- Image prompt lock (when image_gen is on, no text): clean Swiss Isotype infographic on pale neutral paper with vermilion red highlighted pictograms and cool grey base icons, no text

## How it moves
- Entry: `rise` · spring damping 18, stiffness 200, mass 0.75
- Transitions: cut, wipe-up (6 frames) · stagger 2 frames · camera push 0 · bounce moments <= 1

## Never
- no crossfades or dissolves
- no particles
- no camera shake
- no lens flares
- no glowing grid floors
- no text in corners
- no neon glows
- Never invent survey ratios or highlight counts; highlightCount and total must come directly from structured data.

## Rules
- Grounded text only: every word on screen must come from the script, brand kit, or structured data.
- Keep important content inside safe zones (clear of caption band and platform UI).
- Deterministic Remotion frames: seeded randomness only, no network calls, local OFL fonts.
