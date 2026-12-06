# Style Prompt: Rubber Hose Reel (`rubber-hose` v1.0.0)

Use this style card when planning or building Remotion scenes in Motion Studio.

## What it suits
Retro 1930s cartoon storytelling and punchy hook reels (#60 Rubber Hose Reel) with original bouncy noodle-limb mascots.

## The look
- Palette: bg `#1C1917` / bg2 `#292524`, ink `#F5F5F0`, muted `#D6D3D1`, accent `#E7E5E4` (text `#FAFAF9`), accent2 `#A8A29E`, surface `#292524`, soft `#44403C` / `#57534E`
- Typography: display `Anton` (68px / hook 84px, weight 800, uppercase=true), body `Inter`, emphasis `Anton` (italic=false, useEmphasisFont=false, underline=false), mono `JetBrains Mono`
- Surface & geometry: radius 18px, stroke 4px, texture `grain`, decor=false, shadow `0 16px 32px rgba(0,0,0,0.42)`
- Layouts: shorts-top, hook-center, hero-top
- Parts (7): rubber-hose, presenter-stage, badge-stamp, steps, icon-cards, hero-image, media
- Image prompt lock (when image_gen is on, no text): 1930s monochrome sepia-grey ink animation room with bold black outlines and subtle vintage grain, no text

## How it moves
- Entry: `pop` · spring damping 12, stiffness 220, mass 0.75
- Transitions: cut, slide-up (6 frames) · stagger 3 frames · camera push 0 · bounce moments <= 1

## Never
- no crossfades or dissolves
- no particles
- no camera shake
- no lens flares
- no glowing grid floors
- no text in corners
- no neon glows
- Never copy classic cartoon IP; draw original monochrome pie-cut-eye characters only.

## Rules
- Grounded text only: every word on screen must come from the script, brand kit, or structured data.
- Keep important content inside safe zones (clear of caption band and platform UI).
- Deterministic Remotion frames: seeded randomness only, no network calls, local OFL fonts.
