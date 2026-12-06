# Studio 3D

- id: studio-3d
- version: 1.0.0
- family: 3d
- layouts: shorts-top, hook-center, hero-top
- parts: scene-3d, presenter-stage, metric-grid, compare-split, browser, stat, steps, checklist, bar-chart, icon-cards, hero-image, media
- image_style: dark studio 3D diorama miniature and product stage lit with soft rim lights, crisp matte materials, no text

## What it suits
Real Three.js 3D beats (Globe Arcs, Exploded View, Data City, Size Lineup, Iso Cutaway, Product Turntable, Clay Diorama, Low-Poly Atlas, Physics Toybox, VEOS Diorama), capped at <= 2 3D beats per reel on KVM 2.

## The look
- bg: #090E1C
- bg2: #0F172A
- ink: #F8FAFC
- muted: #94A3B8
- accent: #38BDF8
- accentText: #7DD3FC
- accent2: #FBBF24
- surface: #131E34
- soft: #172A4D
- soft2: #2A2312
- font_display: Space Grotesk
- font_body: Inter
- font_emphasis: Instrument Serif
- font_mono: JetBrains Mono
- headline: 66
- headline_hook: 82
- label: 36
- min_text: 32
- weight: 800
- letter_spacing: -1
- uppercase: true
- radius: 26
- stroke: 1
- shadow: 0 20px 44px rgba(0,0,0,0.45)
- emphasis_italic: true
- emphasis_font: true
- emphasis_underline: false
- texture: none
- decor: true

## How it moves
- entry: rise
- damping: 16
- stiffness: 180
- mass: 0.85
- transitions: cut, zoom-in, slide-up
- transition_frames: 7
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
- Never exceed 2 real 3D beats per reel on KVM 2; keep WebGL plate at 0.6x with live HTML text on top.
