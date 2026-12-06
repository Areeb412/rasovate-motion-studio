// Brand notepad / client brain (RF-F014/F015, doc 30 s3 style_rules): look and tone from the brand kit, plus liked
// choices saved as style rules. Rules are structured (so they apply mechanically) and mirrored as one human line each
// in style_rules.md, the file Hermes and the engine read (shared location: engine_requests #8).
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import type { Job } from "../../contracts/engine_v1/schema";
import type { Pack } from "../packs/types";
import { readJson, writeJson } from "../jobs/util";

export const StyleRule = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("accent"), hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/) }),
  z.object({ kind: z.literal("avoid_part"), part: z.string() }),
  z.object({ kind: z.literal("prefer_part"), part: z.string() }),
  z.object({ kind: z.literal("avoid_transition"), transition: z.string() }),
  z.object({ kind: z.literal("pace"), value: z.enum(["calm", "medium", "fast"]) }),
  z.object({ kind: z.literal("headline_scale"), value: z.number().min(0.8).max(1.25) }),
  z.object({ kind: z.literal("tone"), text: z.string().max(200) }),
]);
export type StyleRule = z.infer<typeof StyleRule>;
export type SavedRule = StyleRule & { id: string; ts: string; source: string };

export const rulesFile = (root: string, clientId: string) => path.join(root, "clients", clientId, "style_rules.json");

export function readRules(root: string, clientId: string): SavedRule[] {
  const f = rulesFile(root, clientId);
  return fs.existsSync(f) ? readJson<SavedRule[]>(f) : [];
}

const human = (r: StyleRule): string => {
  switch (r.kind) {
    case "accent": return `Use ${r.hex} as the accent colour.`;
    case "avoid_part": return `Avoid the "${r.part}" visual.`;
    case "prefer_part": return `Prefer the "${r.part}" visual when it fits.`;
    case "avoid_transition": return `Never use the "${r.transition}" transition.`;
    case "pace": return `Pace: ${r.value}.`;
    case "headline_scale": return `Headlines ${r.value > 1 ? "bigger" : "smaller"} (x${r.value}).`;
    case "tone": return `Tone: ${r.text}`;
  }
};

/** Save a liked choice. Same rule kind+target replaces the older one (the latest preference wins). */
export function saveRule(root: string, clientId: string, rule: StyleRule, source = "chat"): SavedRule {
  const r = StyleRule.parse(rule);
  const all = readRules(root, clientId);
  const target = (x: StyleRule) => `${x.kind}:${"part" in x ? x.part : "transition" in x ? x.transition : ""}`;
  const kept = all.filter((x) => target(x) !== target(r));
  const saved: SavedRule = { ...r, id: `r${Date.now().toString(36)}`, ts: new Date().toISOString(), source };
  kept.push(saved);
  writeJson(rulesFile(root, clientId), kept);
  fs.writeFileSync(path.join(root, "clients", clientId, "style_rules.md"), ["# Style rules (liked choices)", "", ...kept.map((x) => `- ${human(x)} _(${x.ts.slice(0, 10)}, ${x.source})_`), ""].join("\n"));
  return saved;
}

const hexLum = (hex: string): number => {
  const m = hex.match(/^#([0-9a-f]{6})$/i);
  if (!m) return 0.5;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const s = parseInt(m[1].slice(i, i + 2), 16) / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const hexContrast = (a: string, b: string): number => {
  const [l1, l2] = [hexLum(a), hexLum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

/** Apply brand kit + rules to a pack for one job (never touches the pack on disk). Preserves pack light/dark polarity and WCAG contrast. */
export function applyBrain(pack: Pack, job: Job, rules: SavedRule[]): { pack: Pack; tone: string | null; prefer: string[] } {
  const p = structuredClone(pack);
  const bk = job.brand_kit;
  const packDark = hexLum(p.tokens.colors.bg) < 0.2;
  if (bk.background_color_hex && (hexLum(bk.background_color_hex) < 0.2) === packDark) {
    p.tokens.colors.bg = bk.background_color_hex;
  }
  if (
    bk.text_color_hex &&
    hexContrast(bk.text_color_hex, p.tokens.colors.bg) >= 4.5 &&
    hexContrast(bk.text_color_hex, p.tokens.colors.surface) >= 4.5
  ) {
    p.tokens.colors.ink = bk.text_color_hex;
  }
  if (bk.accent_color_hex && hexContrast(bk.accent_color_hex, p.tokens.colors.bg) >= 3.0) {
    p.tokens.colors.accent = bk.accent_color_hex;
    if (hexContrast(bk.accent_color_hex, p.tokens.colors.bg) >= 4.5 && hexContrast(bk.accent_color_hex, p.tokens.colors.surface) >= 4.5) {
      p.tokens.colors.accentText = bk.accent_color_hex;
    }
  }
  if (bk.primary_font) p.tokens.fonts.display = bk.primary_font;
  if (bk.secondary_font) p.tokens.fonts.emphasis = bk.secondary_font;
  let tone: string | null = null;
  const prefer: string[] = [];
  for (const r of rules) {
    if (r.kind === "accent") p.tokens.colors.accent = r.hex;
    if (r.kind === "avoid_part") p.parts = p.parts.filter((x) => x !== r.part);
    if (r.kind === "prefer_part") prefer.push(r.part);
    if (r.kind === "avoid_transition") p.motion.transitions = p.motion.transitions.filter((t) => t !== r.transition).length ? p.motion.transitions.filter((t) => t !== r.transition) : ["cut"];
    if (r.kind === "pace") {
      const e = { calm: 0.2, medium: 0.5, fast: 0.85 }[r.value];
      p.motion.spring = { damping: +(24 - e * 14).toFixed(1), stiffness: Math.round(90 + e * 160), mass: +(1 - e * 0.4).toFixed(2) };
      p.motion.transitionFrames = Math.round(12 - e * 7);
    }
    if (r.kind === "headline_scale") {
      p.tokens.type.headline = Math.round(p.tokens.type.headline * r.value);
      p.tokens.type.headlineHook = Math.round(p.tokens.type.headlineHook * r.value);
    }
    if (r.kind === "tone") tone = r.text;
  }
  return { pack: p, tone, prefer };
}
