---
name: part-builder
description: Write one new Motion Studio part (a React component rendered by Remotion) from the part template, following the pack tokens. Used by the builder pool (codex exec) when a beat plan needs a part the library does not have.
---

# Part builder (Rasovate Motion Studio)

You write ONE file: `part.tsx` in the current directory. Nothing else.

## The contract

```tsx
import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import type { PartProps } from "../../core";

type Props = { /* the props listed in the request, nothing more */ };

export const Part: React.FC<PartProps<Props>> = ({ props, tokens, motion, box }) => {
  const frame = useCurrentFrame();          // frame inside the beat, starts at 0
  const { fps } = useVideoConfig();
  // entries are timed by props.at (seconds into the beat) -> frame = Math.round(at * fps)
  // ... draw inside `box` ({x, y, w, h} in canvas pixels, absolute position)
};
```

- `tokens`: `colors` (bg, bg2, ink, muted, accent, accent2, surface, soft, soft2), `fonts` (display, body, emphasis, mono), `type` (headline, label, minText, weight, letterSpacing, uppercase), `radius`, `shadow`, `stroke`.
- `motion`: `spring` config for `spring()`, `stagger` frames, `entry` style.

## Rules (the lint rejects anything else)

1. Imports: only `react`, `remotion`, `@remotion/shapes`, `@remotion/paths`, `@remotion/noise`, `@remotion/motion-blur`, `lucide-react`, `@tabler/icons-react`, `d3-*` (scale/shape/array/interpolate/ease/path/hierarchy/geo), `katex`, and `import type { PartProps } from "../../core"`.
2. Every word on screen comes from `props`. Never write words or numbers in the code. Put every text element in a tag with `data-text-slot="<part>-<role>"`.
3. Animate only from `useCurrentFrame()` with `spring`/`interpolate`. No `Math.random` (use `random("seed")` from remotion), no `Date`, no timers, no `requestAnimationFrame`.
4. No network: no `fetch`, no remote URLs, no `<img src="http...">`. Icons come from lucide/tabler; shapes are drawn in SVG/CSS.
5. Stay inside `box`. Text never smaller than `tokens.type.minText`. Never scale text up with CSS (`scale > 1` blurs it); move it, fade it, or reveal it instead.
6. Colours and fonts only from `tokens`. No crossfades, no particles, no camera shake, no lens flares, no neon unless the request says the pack is a glow pack.
7. Moving parts: animate `transform`/`opacity`/`clip-path` only (cheap to render) and add `willChange: "transform"`.
8. Plain, readable code, under 200 lines.

## Output

Write `part.tsx`. Then reply with one line: the part name and what it shows.
