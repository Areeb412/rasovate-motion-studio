# Style Prompt: Flat Cartoon (`flat-cartoon` v1.0.0)

Use this style card when planning or building Remotion scenes in Motion Studio.

## What it suits
Friendly educational explainers, mascot hosts, and animated layered presenters (Notion Part 5 Flat Cartoon + Presenters).

## The look
- Palette: bg `#FFFBEB` / bg2 `#FEF3C7`, ink `#0F172A`, muted `#475569`, accent `#2563EB` (text `#1D4ED8`), accent2 `#D97706`, surface `#FFFFFF`, soft `#DBEAFE` / `#FEF3C7`
- Typography: display `Fredoka` (66px / hook 82px, weight 700, uppercase=false), body `Inter`, emphasis `Fredoka` (italic=false, useEmphasisFont=false, underline=true), mono `JetBrains Mono`
- Surface & geometry: radius 26px, stroke 4px, texture `none`, decor=false, shadow `6px 6px 0 #1E293B`
- Layouts: shorts-top, hook-center, hero-top
- Parts (8): flat-cartoon, presenter-stage, flat-scene, compare-split, steps, icon-cards, hero-image, media
- Image prompt lock (when image_gen is on, no text): bold bright flat-vector explainer character on sunny yellow studio backdrop with thick ink outlines, no text

## How it moves
- Entry: `pop` · spring damping 14, stiffness 210, mass 0.75
- Transitions: cut, slide-up (6 frames) · stagger 3 frames · camera push 0 · bounce moments <= 1

## Never
- no crossfades or dissolves
- no particles
- no camera shake
- no lens flares
- no glowing grid floors
- no text in corners
- no neon glows
- Never use copyrighted cartoon characters; keep thick clean outlines and lip-synced presenter mouths.

## Rules
- Grounded text only: every word on screen must come from the script, brand kit, or structured data.
- Keep important content inside safe zones (clear of caption band and platform UI).
- Deterministic Remotion frames: seeded randomness only, no network calls, local OFL fonts.
