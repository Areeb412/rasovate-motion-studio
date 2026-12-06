# Style Prompt: Neon Glow (`neon-glow` v1.0.0)

Use this style card when planning or building Remotion scenes in Motion Studio.

## What it suits
AI, futuristic tech, high-energy dark explainers, and Glow Orb / Glow World / Hologram / Neon Silhouette looks.

## The look
- Palette: bg `#0D071A` / bg2 `#1A0B2E`, ink `#F8F4FF`, muted `#B9A3D6`, accent `#FF4FD8` (text `#FF7CE5`), accent2 `#29E3FF`, surface `#180E2E`, soft `#3B1254` / `#122E4A`
- Typography: display `Space Grotesk` (86px / hook 108px, weight 700, uppercase=false), body `Inter`, emphasis `Space Grotesk` (italic=false, useEmphasisFont=false, underline=true), mono `JetBrains Mono`
- Surface & geometry: radius 24px, stroke 1px, texture `none`, decor=true, shadow `0 14px 32px rgba(255,79,216,0.22)`
- Layouts: hook-center, hero-top, list-top
- Parts (15): notification, metric-grid, stat, steps, checklist, bar-chart, terminal, browser, flow, timeline, badge-stamp, icon-cards, node-graph, hero-image, media
- Image prompt lock (when image_gen is on, no text): luminous minimalist glowing glass object on deep obsidian dark backdrop, electric cyan and violet rim light, no text, no logos

## How it moves
- Entry: `rise` · spring damping 16, stiffness 175, mass 0.72
- Transitions: wipe-up, zoom-in, cut (7 frames) · stagger 4 frames · camera push 0.04 · bounce moments <= 1

## Never
- no crossfades or dissolves
- no particles
- no camera shake
- no lens flares
- no glowing grid floors
- no text in corners
- Never wash out text contrast with heavy bloom; keep text crisp white or high-contrast cyan.

## Rules
- Grounded text only: every word on screen must come from the script, brand kit, or structured data.
- Keep important content inside safe zones (clear of caption band and platform UI).
- Deterministic Remotion frames: seeded randomness only, no network calls, local OFL fonts.
