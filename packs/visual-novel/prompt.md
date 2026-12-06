# Style Prompt: Visual Novel (`visual-novel` v1.0.0)

Use this style card when planning or building Remotion scenes in Motion Studio.

## What it suits
Character-led dialogue explainers and narrative skits (#59 Visual Novel) with original illustrated hosts and lip-sync.

## The look
- Palette: bg `#1E1B4B` / bg2 `#312E81`, ink `#F8FAFC`, muted `#C4B5FD`, accent `#EC4899` (text `#F9A8D4`), accent2 `#38BDF8`, surface `#2E1065`, soft `#4C1D95` / `#1E3A8A`
- Typography: display `Space Grotesk` (64px / hook 80px, weight 800, uppercase=false), body `Inter`, emphasis `Space Grotesk` (italic=false, useEmphasisFont=false, underline=false), mono `JetBrains Mono`
- Surface & geometry: radius 24px, stroke 2px, texture `none`, decor=false, shadow `0 16px 36px rgba(15,23,42,0.42)`
- Layouts: shorts-top, hook-center, hero-top
- Parts (7): visual-novel, presenter-stage, chat-story, steps, icon-cards, hero-image, media
- Image prompt lock (when image_gen is on, no text): soft painted sunlit anime studio interior background in pastel sky and lavender, clean flat shading, no text

## How it moves
- Entry: `rise` · spring damping 16, stiffness 190, mass 0.8
- Transitions: cut, slide-up (6 frames) · stagger 3 frames · camera push 0 · bounce moments <= 1

## Never
- no crossfades or dissolves
- no particles
- no camera shake
- no lens flares
- no glowing grid floors
- no text in corners
- no neon glows
- Never use copyrighted anime IP; use original code-drawn characters and lip-sync visemes.

## Rules
- Grounded text only: every word on screen must come from the script, brand kit, or structured data.
- Keep important content inside safe zones (clear of caption band and platform UI).
- Deterministic Remotion frames: seeded randomness only, no network calls, local OFL fonts.
