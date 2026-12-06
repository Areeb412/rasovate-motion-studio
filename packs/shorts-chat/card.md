# Shorts: Chat Story

- id: shorts-chat
- version: 1.0.0
- family: format
- layouts: shorts-top, hook-center, hero-top
- parts: chat-story, notification, checklist, icon-cards, hero-image, media
- image_style: clean minimalist mobile chat interface illustration on soft pale slate background, teal accents, no text

## What it suits
Conversational dialogue and customer-story Shorts (#41 Chat Story) told through timed message bubbles.

## The look
- bg: #EFF3F8
- bg2: #E2E8F0
- ink: #0F172A
- muted: #475569
- accent: #0F766E
- accentText: #0F766E
- accent2: #16A34A
- surface: #FFFFFF
- soft: #CCFBF1
- soft2: #DCFCE7
- font_display: Inter
- font_body: Inter
- font_emphasis: Inter
- font_mono: JetBrains Mono
- headline: 60
- headline_hook: 74
- label: 34
- min_text: 32
- weight: 800
- letter_spacing: -1
- uppercase: false
- radius: 24
- stroke: 0
- shadow: 0 12px 28px rgba(15,23,42,0.10)
- emphasis_italic: false
- emphasis_font: false
- emphasis_underline: false
- texture: none
- decor: false

## How it moves
- entry: rise
- damping: 18
- stiffness: 200
- mass: 0.7
- transitions: cut, slide-up
- transition_frames: 6
- camera_push: 0
- stagger: 4
- bounce_moments: 1

## Never
- crossfade: true
- particles: true
- camera_shake: true
- lens_flare: true
- glow_grid_floor: true
- text_in_corners: true
- neon: true
- Never invent extra messages or sender names; render only the supplied chat script.
