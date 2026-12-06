# Style Prompt: Shorts: Quiz Countdown (`shorts-quiz` v1.0.0)

Use this style card when planning or building Remotion scenes in Motion Studio.

## What it suits
Trivia Shorts, knowledge checks, and interactive #38 Quiz Countdown reels with grounded answers and reveal facts.

## The look
- Palette: bg `#C2410C` / bg2 `#9A3412`, ink `#FFFFFF`, muted `#FED7AA`, accent `#22C55E` (text `#FEF9C3`), accent2 `#FBBF24`, surface `#7C2D12`, soft `#9A3412` / `#14532D`
- Typography: display `Space Grotesk` (66px / hook 82px, weight 800, uppercase=true), body `Inter`, emphasis `Space Grotesk` (italic=false, useEmphasisFont=false, underline=false), mono `JetBrains Mono`
- Surface & geometry: radius 24px, stroke 0px, texture `none`, decor=true, shadow `0 14px 28px rgba(0,0,0,0.22)`
- Layouts: shorts-top, hook-center, hero-top
- Parts (8): quiz-countdown, stat, steps, checklist, badge-stamp, icon-cards, hero-image, media
- Image prompt lock (when image_gen is on, no text): vibrant editorial quiz card illustration on warm vermilion backdrop, crisp flat geometric shapes, no text

## How it moves
- Entry: `pop` · spring damping 14, stiffness 220, mass 0.7
- Transitions: cut, slide-up (6 frames) · stagger 3 frames · camera push 0 · bounce moments <= 1

## Never
- no crossfades or dissolves
- no particles
- no camera shake
- no lens flares
- no glowing grid floors
- no text in corners
- no neon glows
- Never invent quiz answers, facts, or countdown numbers; every option and stat must come from structured input.

## Rules
- Grounded text only: every word on screen must come from the script, brand kit, or structured data.
- Keep important content inside safe zones (clear of caption band and platform UI).
- Deterministic Remotion frames: seeded randomness only, no network calls, local OFL fonts.
