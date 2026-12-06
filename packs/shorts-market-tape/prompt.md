# Style Prompt: Shorts: Market Tape (`shorts-market-tape` v1.0.0)

Use this style card when planning or building Remotion scenes in Motion Studio.

## What it suits
Finance, pricing, and market-move Shorts (#37 Market Tape) driven by real OHLC series and computed delta percentages.

## The look
- Palette: bg `#090C10` / bg2 `#0D1117`, ink `#F8FAFC`, muted `#94A3B8`, accent `#EF4444` (text `#FCA5A5`), accent2 `#22C55E`, surface `#11161F`, soft `#2A1215` / `#0E291A`
- Typography: display `Space Grotesk` (66px / hook 82px, weight 800, uppercase=true), body `Inter`, emphasis `JetBrains Mono` (italic=false, useEmphasisFont=false, underline=false), mono `JetBrains Mono`
- Surface & geometry: radius 18px, stroke 1px, texture `grid`, decor=false, shadow `0 14px 32px rgba(0,0,0,0.48)`
- Layouts: shorts-top, hook-center, hero-top
- Parts (7): market-tape, bar-chart, stat, terminal, icon-cards, hero-image, media
- Image prompt lock (when image_gen is on, no text): dark financial trading terminal aesthetic with emerald and crimson candlestick geometry, minimal grid, no text

## How it moves
- Entry: `type` · spring damping 18, stiffness 210, mass 0.7
- Transitions: cut, wipe-up (6 frames) · stagger 2 frames · camera push 0 · bounce moments <= 1

## Never
- no crossfades or dissolves
- no particles
- no camera shake
- no lens flares
- no glowing grid floors
- no text in corners
- no neon glows
- Never invent stock prices, candles, or percentage changes; compute changePct strictly from supplied OHLC candles.

## Rules
- Grounded text only: every word on screen must come from the script, brand kit, or structured data.
- Keep important content inside safe zones (clear of caption band and platform UI).
- Deterministic Remotion frames: seeded randomness only, no network calls, local OFL fonts.
