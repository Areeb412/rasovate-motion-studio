# Shorts: Versus Split

- id: shorts-versus
- version: 1.0.0
- family: format
- layouts: shorts-top, hook-center, hero-top
- parts: versus-split, compare-split, bar-chart, stat, icon-cards, hero-image, media
- image_style: high-contrast split-screen comparison backdrop in coral vermilion and royal blue, clean flat badges, no text

## What it suits
Head-to-head comparison Shorts (#42 Versus Split) with grounded side-by-side metrics and deterministic tallies.

## The look
- bg: #0F172A
- bg2: #1E293B
- ink: #F8FAFC
- muted: #CBD5E1
- accent: #F97316
- accentText: #FDE047
- accent2: #3B82F6
- surface: #1E293B
- soft: #431407
- soft2: #172554
- font_display: Anton
- font_body: Inter
- font_emphasis: Space Grotesk
- font_mono: JetBrains Mono
- headline: 66
- headline_hook: 82
- label: 36
- min_text: 32
- weight: 800
- letter_spacing: 1
- uppercase: true
- radius: 22
- stroke: 0
- shadow: 0 16px 34px rgba(0,0,0,0.38)
- emphasis_italic: false
- emphasis_font: false
- emphasis_underline: false
- texture: none
- decor: false

## How it moves
- entry: pop
- damping: 14
- stiffness: 220
- mass: 0.7
- transitions: cut, push-left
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
- Never fabricate comparison stats or final scores; compute the tally strictly from supplied row winners.
