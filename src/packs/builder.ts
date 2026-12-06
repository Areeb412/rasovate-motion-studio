// Style builder (Ripping RP-P48 class): bounded, typed sliders compile into a pack variant. Every slider is clamped,
// every output is validated by the Pack schema, and the same sliders always give the same variant id.
import { z } from "zod";
import { Pack } from "./types";
import { sha } from "../jobs/util";

export const Sliders = z.object({
  /** 0 = minimal (one part, no decoration), 1 = rich (more parts, decoration) */
  detail: z.number().min(0).max(1).default(0.5),
  /** 0 = calm (soft springs, long transitions), 1 = punchy (snappy springs, short transitions, bigger push) */
  motion: z.number().min(0).max(1).default(0.5),
  type: z.enum(["pack", "sans", "serif", "mono", "rounded", "condensed"]).default("pack"),
  texture: z.enum(["none", "paper", "grain", "grid", "dots"]).default("none"),
  /** hue rotation of the accent colours in degrees, -180..180 (0 = pack colours) */
  hue: z.number().min(-180).max(180).default(0),
  /** -1 darker .. +1 lighter background */
  lightness: z.number().min(-1).max(1).default(0),
  corners: z.number().min(0).max(1).default(0.5),
  /** 0..1 how closely to follow a reference Style DNA when one is given (0 = pack only) */
  closeness: z.number().min(0).max(1).default(0),
});
export type Sliders = z.infer<typeof Sliders>;

/** Style DNA v1 subset from the engine's Reference Lab (prompt 2): palette and type class drive a pack variant. */
export const StyleDnaLite = z.object({
  palette: z.array(z.string().regex(/^#[0-9A-Fa-f]{6}$/)).min(3).optional(),
  type_class: z.enum(["serif", "sans", "condensed", "mono", "script", "rounded"]).optional(),
  pacing: z.enum(["calm", "medium", "fast"]).optional(),
}).passthrough();
export type StyleDnaLite = z.infer<typeof StyleDnaLite>;

const FONT_SETS: Record<string, { display: string; body: string; emphasis: string }> = {
  sans: { display: "Inter", body: "Inter", emphasis: "Instrument Serif" },
  serif: { display: "Instrument Serif", body: "Inter", emphasis: "Instrument Serif" },
  mono: { display: "JetBrains Mono", body: "JetBrains Mono", emphasis: "Space Grotesk" },
  rounded: { display: "Fredoka", body: "Fredoka", emphasis: "Caveat" },
  condensed: { display: "Anton", body: "Inter", emphasis: "Instrument Serif" },
};

const hex2hsl = (hex: string): [number, number, number] => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  const l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn;
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
};
const hsl2hex = ([h, s, l]: [number, number, number]): string => {
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
};
const rotate = (hex: string, deg: number) => {
  const [h, s, l] = hex2hsl(hex);
  return hsl2hex([(h + deg + 360) % 360, s, l]);
};
const lighten = (hex: string, amt: number) => {
  const [h, s, l] = hex2hsl(hex);
  return hsl2hex([h, s, Math.max(0, Math.min(1, l + amt))]);
};
const lerpHex = (a: string, b: string, t: number) => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return "#" + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, "0")).join("").toUpperCase();
};

export function variantId(base: Pack, s: Sliders, dna?: StyleDnaLite): string {
  return `${base.id}-v${sha({ b: base.id, bv: base.version, s, dna: dna ?? null }).slice(0, 6)}`;
}

export function compileVariant(base: Pack, slidersIn: Partial<Sliders>, dnaIn?: StyleDnaLite): Pack {
  const s = Sliders.parse(slidersIn);
  const dna = dnaIn ? StyleDnaLite.parse(dnaIn) : undefined;
  const t = structuredClone(base.tokens);
  const m = structuredClone(base.motion);
  // colour: hue rotation on accents, lightness on backgrounds, then pull towards the reference palette by `closeness`
  if (s.hue) for (const k of ["accent", "accent2", "soft", "soft2"] as const) t.colors[k] = rotate(t.colors[k], s.hue);
  if (s.lightness) {
    t.colors.bg = lighten(t.colors.bg, s.lightness * 0.25);
    if (t.colors.bg2) t.colors.bg2 = lighten(t.colors.bg2, s.lightness * 0.25);
  }
  if (dna?.palette && s.closeness > 0) {
    const [bg, ink, accent, accent2] = dna.palette;
    t.colors.bg = lerpHex(t.colors.bg, bg, s.closeness);
    t.colors.ink = lerpHex(t.colors.ink, ink, s.closeness);
    t.colors.accent = lerpHex(t.colors.accent, accent, s.closeness);
    if (accent2) t.colors.accent2 = lerpHex(t.colors.accent2, accent2, s.closeness);
  }
  // type
  const typeClass = dna?.type_class && s.closeness >= 0.5 && dna.type_class !== "script" ? dna.type_class : s.type;
  if (typeClass !== "pack" && FONT_SETS[typeClass]) Object.assign(t.fonts, FONT_SETS[typeClass]);
  if (typeClass === "condensed") t.type.uppercase = true;
  // corners
  t.radius = Math.round(4 + s.corners * 52);
  // motion energy (bounded): springs, transition length, camera push
  const energy = dna?.pacing && s.closeness >= 0.5 ? { calm: 0.2, medium: 0.5, fast: 0.85 }[dna.pacing] : s.motion;
  m.spring = { damping: +(24 - energy * 14).toFixed(1), stiffness: Math.round(90 + energy * 160), mass: +(1 - energy * 0.4).toFixed(2) };
  m.transitionFrames = Math.round(12 - energy * 7);
  m.cameraPush = +(0.01 + energy * 0.05).toFixed(3);
  m.stagger = Math.round(7 - energy * 4);
  m.entry = energy > 0.75 ? "pop" : base.motion.entry;
  t.texture = s.texture;
  // detail: how many parts per beat the planner may use, and whether decorative shapes show
  t.decor = s.detail >= 0.35;
  const v = Pack.parse({
    ...base,
    id: variantId(base, s, dna),
    version: `${base.version}+v`,
    name: `${base.name} (variant)`,
    tokens: t,
    motion: m,
    variantOf: base.id,
    sliders: s,
  });
  return v;
}
