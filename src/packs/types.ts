// Style pack runtime format. B3's card.md compiles into these files; B2 ships one core pack.
import { z } from "zod";

const hex = z.string().regex(/^#[0-9A-Fa-f]{6}$/);

export const Tokens = z.object({
  colors: z.object({ bg: hex, bg2: hex.optional(), ink: hex, muted: hex, accent: hex, accent2: hex, surface: hex, soft: hex, soft2: hex, /** accent for words: must reach WCAG 3:1 on bg (large text) */ accentText: hex.optional() }),
  fonts: z.object({ display: z.string(), body: z.string(), emphasis: z.string(), mono: z.string() }),
  type: z.object({
    headline: z.number().int().min(40).max(160),
    headlineHook: z.number().int().min(40).max(200),
    label: z.number().int().min(24).max(80),
    minText: z.number().int().min(24).max(60),
    weight: z.number().int().min(300).max(900),
    letterSpacing: z.number().min(-6).max(10).default(0),
    uppercase: z.boolean().default(false),
  }),
  radius: z.number().min(0).max(80),
  shadow: z.string(),
  stroke: z.number().min(0).max(12).default(0),
  emphasis: z.object({ italic: z.boolean().default(false), useEmphasisFont: z.boolean().default(false), underline: z.boolean().default(false) }),
  texture: z.enum(["none", "paper", "grain", "grid", "dots"]).default("none"),
  decor: z.boolean().default(true),
});
export type Tokens = z.infer<typeof Tokens>;

export const Motion = z.object({
  entry: z.enum(["rise", "pop", "type"]),
  spring: z.object({ damping: z.number(), stiffness: z.number(), mass: z.number().default(1) }),
  transitions: z.array(z.string()).min(1),
  transitionFrames: z.number().int().min(0).max(20),
  cameraPush: z.number().min(0).max(0.12),
  stagger: z.number().int().min(0).max(12),
  bounceMoments: z.number().int().min(0).max(3).default(1),
});
export type Motion = z.infer<typeof Motion>;

export const Never = z.object({
  crossfade: z.boolean().default(true),
  particles: z.boolean().default(true),
  cameraShake: z.boolean().default(true),
  lensFlare: z.boolean().default(true),
  glowGridFloor: z.boolean().default(true),
  textInCorners: z.boolean().default(true),
  neon: z.boolean().default(true),
  extra: z.array(z.string()).default([]),
});
export type Never = z.infer<typeof Never>;

export const Pack = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  version: z.string(),
  name: z.string(),
  family: z.enum(["flat", "blueprint", "editorial", "glow", "paper", "kinetic", "3d", "format", "character", "tech"]),
  suits: z.string(),
  tokens: Tokens,
  motion: Motion,
  never: Never,
  layouts: z.array(z.string()).min(1),
  parts: z.array(z.string()).min(1),
  /** image prompt style for Codex $imagegen (no text in images) */
  imageStyle: z.string().optional(),
  variantOf: z.string().optional(),
  sliders: z.record(z.string(), z.unknown()).optional(),
});
export type Pack = z.infer<typeof Pack>;
