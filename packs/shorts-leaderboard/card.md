# Shorts: Live Leaderboard

- id: shorts-leaderboard
- version: 1.0.0
- family: format
- layouts: shorts-top, hook-center, hero-top
- parts: live-leaderboard, bar-chart, stat, top5-countdown, icon-cards, hero-image, media
- image_style: sleek dark sports and data broadcast leaderboard screen with glowing cyan and gold bars, crisp grid lines, no text

## What it suits
Animated benchmark rankings, live standings, and race-bar Shorts (Notion Part 7 Live Leaderboard).

## The look
- bg: #0B1020
- bg2: #111936
- ink: #F8FAFC
- muted: #94A3B8
- accent: #38BDF8
- accentText: #7DD3FC
- accent2: #FBBF24
- surface: #131C33
- soft: #172A4E
- soft2: #2B2412
- font_display: Space Grotesk
- font_body: Inter
- font_emphasis: Space Grotesk
- font_mono: JetBrains Mono
- headline: 64
- headline_hook: 80
- label: 36
- min_text: 32
- weight: 800
- letter_spacing: -1
- uppercase: true
- radius: 22
- stroke: 1
- shadow: 0 16px 36px rgba(0,0,0,0.45)
- emphasis_italic: false
- emphasis_font: false
- emphasis_underline: false
- texture: dots
- decor: true

## How it moves
- entry: pop
- damping: 16
- stiffness: 210
- mass: 0.75
- transitions: cut, slide-up
- transition_frames: 6
- camera_push: 0
- stagger: 3
- bounce_moments: 1

## Never
- crossfade: true
- particles: true
- camera_shake: true
- lens_flare: true
- glow_grid_floor: true
- text_in_corners: true
- neon: true
- Never invent leaderboard scores or rankings; every entry value and unit must be supplied in structured data.
