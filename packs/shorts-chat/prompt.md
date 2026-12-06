# Style Prompt: Shorts: Chat Story (`shorts-chat` v1.0.0)

Use this style card when planning or building Remotion scenes in Motion Studio.

## What it suits
Conversational dialogue and customer-story Shorts (#41 Chat Story) told through timed message bubbles.

## The look
- Palette: bg `#EFF3F8` / bg2 `#E2E8F0`, ink `#0F172A`, muted `#475569`, accent `#0F766E` (text `#0F766E`), accent2 `#16A34A`, surface `#FFFFFF`, soft `#CCFBF1` / `#DCFCE7`
- Typography: display `Inter` (60px / hook 74px, weight 800, uppercase=false), body `Inter`, emphasis `Inter` (italic=false, useEmphasisFont=false, underline=false), mono `JetBrains Mono`
- Surface & geometry: radius 24px, stroke 0px, texture `none`, decor=false, shadow `0 12px 28px rgba(15,23,42,0.10)`
- Layouts: shorts-top, hook-center, hero-top
- Parts (6): chat-story, notification, checklist, icon-cards, hero-image, media
- Image prompt lock (when image_gen is on, no text): clean minimalist mobile chat interface illustration on soft pale slate background, teal accents, no text

## How it moves
- Entry: `rise` · spring damping 18, stiffness 200, mass 0.7
- Transitions: cut, slide-up (6 frames) · stagger 4 frames · camera push 0 · bounce moments <= 1

## Never
- no crossfades or dissolves
- no particles
- no camera shake
- no lens flares
- no glowing grid floors
- no text in corners
- no neon glows
- Never invent extra messages or sender names; render only the supplied chat script.

## Rules
- Grounded text only: every word on screen must come from the script, brand kit, or structured data.
- Keep important content inside safe zones (clear of caption band and platform UI).
- Deterministic Remotion frames: seeded randomness only, no network calls, local OFL fonts.
