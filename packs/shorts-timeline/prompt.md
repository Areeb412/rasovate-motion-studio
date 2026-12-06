# Style Prompt: Shorts: Timeline Rail (`shorts-timeline` v1.0.0)

Use this style card when planning or building Remotion scenes in Motion Studio.

## What it suits
Historical milestones, company timelines, and chronological explainer Shorts (#28 Timeline Rail).

## The look
- Palette: bg `#0E3026` / bg2 `#0A241C`, ink `#F5EFE2`, muted `#B7C9C1`, accent `#E2A43B` (text `#FCD34D`), accent2 `#F5EFE2`, surface `#164034`, soft `#1E4D3E` / `#2E3A24`
- Typography: display `Space Grotesk` (64px / hook 80px, weight 800, uppercase=false), body `Inter`, emphasis `Instrument Serif` (italic=true, useEmphasisFont=true, underline=false), mono `JetBrains Mono`
- Surface & geometry: radius 22px, stroke 0px, texture `paper`, decor=false, shadow `0 14px 30px rgba(0,0,0,0.32)`
- Layouts: shorts-top, hook-center, hero-top
- Parts (7): timeline-rail, timeline, steps, stat, icon-cards, hero-image, media
- Image prompt lock (when image_gen is on, no text): deep forest green editorial history backdrop with warm cream cards and burnished gold accents, no text

## How it moves
- Entry: `rise` · spring damping 18, stiffness 180, mass 0.8
- Transitions: cut, slide-up (7 frames) · stagger 4 frames · camera push 0 · bounce moments <= 1

## Never
- no crossfades or dissolves
- no particles
- no camera shake
- no lens flares
- no glowing grid floors
- no text in corners
- no neon glows
- Never invent historical years or dates; every milestone must come from structured input.

## Rules
- Grounded text only: every word on screen must come from the script, brand kit, or structured data.
- Keep important content inside safe zones (clear of caption band and platform UI).
- Deterministic Remotion frames: seeded randomness only, no network calls, local OFL fonts.
