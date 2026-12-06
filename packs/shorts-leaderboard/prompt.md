# Style Prompt: Shorts: Live Leaderboard (`shorts-leaderboard` v1.0.0)

Use this style card when planning or building Remotion scenes in Motion Studio.

## What it suits
Animated benchmark rankings, live standings, and race-bar Shorts (Notion Part 7 Live Leaderboard).

## The look
- Palette: bg `#0B1020` / bg2 `#111936`, ink `#F8FAFC`, muted `#94A3B8`, accent `#38BDF8` (text `#7DD3FC`), accent2 `#FBBF24`, surface `#131C33`, soft `#172A4E` / `#2B2412`
- Typography: display `Space Grotesk` (64px / hook 80px, weight 800, uppercase=true), body `Inter`, emphasis `Space Grotesk` (italic=false, useEmphasisFont=false, underline=false), mono `JetBrains Mono`
- Surface & geometry: radius 22px, stroke 1px, texture `dots`, decor=true, shadow `0 16px 36px rgba(0,0,0,0.45)`
- Layouts: shorts-top, hook-center, hero-top
- Parts (7): live-leaderboard, bar-chart, stat, top5-countdown, icon-cards, hero-image, media
- Image prompt lock (when image_gen is on, no text): sleek dark sports and data broadcast leaderboard screen with glowing cyan and gold bars, crisp grid lines, no text

## How it moves
- Entry: `pop` · spring damping 16, stiffness 210, mass 0.75
- Transitions: cut, slide-up (6 frames) · stagger 3 frames · camera push 0 · bounce moments <= 1

## Never
- no crossfades or dissolves
- no particles
- no camera shake
- no lens flares
- no glowing grid floors
- no text in corners
- no neon glows
- Never invent leaderboard scores or rankings; every entry value and unit must be supplied in structured data.

## Rules
- Grounded text only: every word on screen must come from the script, brand kit, or structured data.
- Keep important content inside safe zones (clear of caption band and platform UI).
- Deterministic Remotion frames: seeded randomness only, no network calls, local OFL fonts.
