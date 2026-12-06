# Style Prompt: Paper Collage (`paper-collage` v1.0.0)

Use this style card when planning or building Remotion scenes in Motion Studio.

## What it suits
Storytelling, cultural commentary, DIY explainers, and #22 Paper Craft / #25 Zine Collage / Paper Desk / Risograph looks.

## The look
- Palette: bg `#F2E9D8` / bg2 `#E6DAC2`, ink `#17161B`, muted `#59554E`, accent `#D91E73` (text `#B3155D`), accent2 `#1C7C54`, surface `#FFFDF7`, soft `#F7C8DC` / `#F5E1A4`
- Typography: display `Space Grotesk` (84px / hook 106px, weight 700, uppercase=false), body `Inter`, emphasis `Caveat` (italic=false, useEmphasisFont=true, underline=true), mono `JetBrains Mono`
- Surface & geometry: radius 8px, stroke 3px, texture `paper`, decor=true, shadow `6px 6px 0 rgba(23,22,27,0.85)`
- Layouts: hook-center, hero-top, list-top
- Parts (15): notification, compare-split, badge-stamp, checklist, timeline, stat, steps, icon-cards, metric-grid, browser, bar-chart, flow, phone, hero-image, media
- Image prompt lock (when image_gen is on, no text): tactile cut-paper craft illustration on warm kraft paper, layered shadows, magenta and forest green accents, no text, no logos

## How it moves
- Entry: `pop` · spring damping 16, stiffness 185, mass 0.7
- Transitions: cut, slide-up, push-left (6 frames) · stagger 4 frames · camera push 0.025 · bounce moments <= 1

## Never
- no crossfades or dissolves
- no particles
- no camera shake
- no lens flares
- no glowing grid floors
- no text in corners
- no neon glows
- Never use glossy digital gradients; keep crisp paper edges and hard drop shadows.

## Rules
- Grounded text only: every word on screen must come from the script, brand kit, or structured data.
- Keep important content inside safe zones (clear of caption band and platform UI).
- Deterministic Remotion frames: seeded randomness only, no network calls, local OFL fonts.
