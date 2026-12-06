# Style Prompt: Studio 3D (`studio-3d` v1.0.0)

Use this style card when planning or building Remotion scenes in Motion Studio.

## What it suits
Real Three.js 3D beats (Globe Arcs, Exploded View, Data City, Size Lineup, Iso Cutaway, Product Turntable, Clay Diorama, Low-Poly Atlas, Physics Toybox, VEOS Diorama), capped at <= 2 3D beats per reel on KVM 2.

## The look
- Palette: bg `#090E1C` / bg2 `#0F172A`, ink `#F8FAFC`, muted `#94A3B8`, accent `#38BDF8` (text `#7DD3FC`), accent2 `#FBBF24`, surface `#131E34`, soft `#172A4D` / `#2A2312`
- Typography: display `Space Grotesk` (66px / hook 82px, weight 800, uppercase=true), body `Inter`, emphasis `Instrument Serif` (italic=true, useEmphasisFont=true, underline=false), mono `JetBrains Mono`
- Surface & geometry: radius 26px, stroke 1px, texture `none`, decor=true, shadow `0 20px 44px rgba(0,0,0,0.45)`
- Layouts: shorts-top, hook-center, hero-top
- Parts (12): scene-3d, presenter-stage, metric-grid, compare-split, browser, stat, steps, checklist, bar-chart, icon-cards, hero-image, media
- Image prompt lock (when image_gen is on, no text): dark studio 3D diorama miniature and product stage lit with soft rim lights, crisp matte materials, no text

## How it moves
- Entry: `rise` · spring damping 16, stiffness 180, mass 0.85
- Transitions: cut, zoom-in, slide-up (7 frames) · stagger 3 frames · camera push 0 · bounce moments <= 1

## Never
- no crossfades or dissolves
- no particles
- no camera shake
- no lens flares
- no glowing grid floors
- no text in corners
- no neon glows
- Never exceed 2 real 3D beats per reel on KVM 2; keep WebGL plate at 0.6x with live HTML text on top.

## Rules
- Grounded text only: every word on screen must come from the script, brand kit, or structured data.
- Keep important content inside safe zones (clear of caption band and platform UI).
- Deterministic Remotion frames: seeded randomness only, no network calls, local OFL fonts.
