# Shorts: Market Tape

- id: shorts-market-tape
- version: 1.0.0
- family: format
- layouts: shorts-top, hook-center, hero-top
- parts: market-tape, bar-chart, stat, terminal, icon-cards, hero-image, media
- image_style: dark financial trading terminal aesthetic with emerald and crimson candlestick geometry, minimal grid, no text

## What it suits
Finance, pricing, and market-move Shorts (#37 Market Tape) driven by real OHLC series and computed delta percentages.

## The look
- bg: #090C10
- bg2: #0D1117
- ink: #F8FAFC
- muted: #94A3B8
- accent: #EF4444
- accentText: #FCA5A5
- accent2: #22C55E
- surface: #11161F
- soft: #2A1215
- soft2: #0E291A
- font_display: Space Grotesk
- font_body: Inter
- font_emphasis: JetBrains Mono
- font_mono: JetBrains Mono
- headline: 66
- headline_hook: 82
- label: 36
- min_text: 32
- weight: 800
- letter_spacing: -1
- uppercase: true
- radius: 18
- stroke: 1
- shadow: 0 14px 32px rgba(0,0,0,0.48)
- emphasis_italic: false
- emphasis_font: false
- emphasis_underline: false
- texture: grid
- decor: false

## How it moves
- entry: type
- damping: 18
- stiffness: 210
- mass: 0.7
- transitions: cut, wipe-up
- transition_frames: 6
- camera_push: 0
- stagger: 2
- bounce_moments: 1

## Never
- crossfade: true
- particles: true
- camera_shake: true
- lens_flare: true
- glow_grid_floor: true
- text_in_corners: true
- neon: true
- Never invent stock prices, candles, or percentage changes; compute changePct strictly from supplied OHLC candles.
