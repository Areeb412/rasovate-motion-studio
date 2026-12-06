# Style Prompt: Minimalistic (`minimalistic` v1.0.0)

Use this style card when planning or building Remotion scenes in Motion Studio.

## What it suits
Founder memos, SaaS product explainers, clean B2B insights, and ReelFactory Minimalistic / Apple One-Take looks.

## The look
- Palette: bg `#FAFAFA` / bg2 `#F2F2F5`, ink `#141418`, muted `#5E616E`, accent `#2563EB` (text `#1D4ED8`), accent2 `#1E40AF`, surface `#FFFFFF`, soft `#E8EEFC` / `#DBEAFE`
- Typography: display `Inter` (82px / hook 104px, weight 700, uppercase=false), body `Inter`, emphasis `Instrument Serif` (italic=true, useEmphasisFont=true, underline=false), mono `JetBrains Mono`
- Surface & geometry: radius 16px, stroke 1px, texture `none`, decor=false, shadow `0 6px 18px rgba(20,20,24,0.06)`
- Layouts: hook-center, hero-top, list-top
- Parts (15): isotype-grid, compare-split, metric-grid, browser, stat, steps, checklist, bar-chart, timeline, notification, icon-cards, flow, phone, hero-image, media
- Image prompt lock (when image_gen is on, no text): minimal studio object on pure alabaster background, crisp soft daylight shadow, cobalt blue accent, no text, no logos

## How it moves
- Entry: `rise` · spring damping 22, stiffness 120, mass 0.9
- Transitions: cut, slide-up (8 frames) · stagger 5 frames · camera push 0.015 · bounce moments <= 0

## Never
- no crossfades or dissolves
- no particles
- no camera shake
- no lens flares
- no glowing grid floors
- no text in corners
- no neon glows
- Never add decorative clutter, thick comic borders, or loud gradients.

## Rules
- Grounded text only: every word on screen must come from the script, brand kit, or structured data.
- Keep important content inside safe zones (clear of caption band and platform UI).
- Deterministic Remotion frames: seeded randomness only, no network calls, local OFL fonts.
