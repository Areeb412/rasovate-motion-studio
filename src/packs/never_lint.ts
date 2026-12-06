// Default "never" lint (prompt 3 B3, doc 30 s4.2):
// no crossfades, no particles unless the style needs them, one bounce moment, no camera shake or lens flares,
// no glowing grid floors, no text in corners, no neon unless the style is glow.
import type { BeatPlan } from "../../contracts/engine_v1/schema";
import type { Pack } from "./types";

export type NeverLintResult = { ok: boolean; errors: string[]; warnings: string[] };

const isHighSatNeon = (hex: string): boolean => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const l = (mx + mn) / 2;
  const s = mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1));
  return s > 0.92 && l > 0.48 && l < 0.72;
};

const isDark = (hex: string): boolean => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.16;
};

/** Lint a compiled style pack against the default "never" rules. */
export function lintPackNever(pack: Pack): NeverLintResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const n = pack.never;
  if (n.crossfade && pack.motion.transitions.some((t) => /cross-?fade|dissolve/i.test(t))) {
    errors.push(`pack ${pack.id}: transition includes crossfade/dissolve while never.crossfade is true`);
  }
  if (pack.motion.bounceMoments > 1 && pack.id !== "bouncy") {
    errors.push(`pack ${pack.id}: bounceMoments=${pack.motion.bounceMoments} exceeds default cap of 1`);
  }
  if (n.neon && pack.family !== "glow") {
    if (/0\s+0\s+\d+px\s+(rgba?\(|#)/i.test(pack.tokens.shadow) && isDark(pack.tokens.colors.bg) && isHighSatNeon(pack.tokens.colors.accent)) {
      errors.push(`pack ${pack.id}: neon glow shadow on dark background is forbidden when never.neon is true (family=${pack.family})`);
    }
  }
  if (n.glowGridFloor && pack.tokens.texture === "grid" && pack.family === "glow") {
    warnings.push(`pack ${pack.id}: grid texture on glow pack — ensure it is subtle backdrop, not a glowing grid floor`);
  }
  return { ok: errors.length === 0, errors, warnings };
}

/** Lint a beat plan against the pack's never-list (called by the plan critic). */
export function lintPlanNever(plan: BeatPlan, pack: Pack): string[] {
  const errors: string[] = [];
  const n = pack.never;
  for (const b of plan.beats) {
    const tag = `beat ${b.id}`;
    if (n.crossfade && /cross-?fade|dissolve/i.test(b.transition_in)) {
      errors.push(`${tag}: crossfade is on the pack's never-list`);
    }
    if (n.cameraShake && b.camera?.move && /shake|jitter|wobble/i.test(b.camera.move)) {
      errors.push(`${tag}: camera shake is on the pack's never-list`);
    }
    if (n.lensFlare && (b.parts.some((p) => /flare/i.test(p.part)) || b.notes.some((x) => /lens.?flare/i.test(x)))) {
      errors.push(`${tag}: lens flare is on the pack's never-list`);
    }
    if (n.particles && b.parts.some((p) => /particle|confetti|spark/i.test(p.part))) {
      errors.push(`${tag}: particles are on the pack's never-list`);
    }
    if (n.glowGridFloor && b.parts.some((p) => /grid-?floor|synth-?floor/i.test(p.part))) {
      errors.push(`${tag}: glowing grid floor is on the pack's never-list`);
    }
    if (n.textInCorners && /corner/i.test(b.layout)) {
      errors.push(`${tag}: text in corners is on the pack's never-list`);
    }
    if (n.neon && pack.family !== "glow" && b.parts.some((p) => /neon/i.test(p.part))) {
      errors.push(`${tag}: neon part "${b.parts.find((p) => /neon/i.test(p.part))?.part}" forbidden on non-glow pack ${pack.id}`);
    }
  }
  return errors;
}

/** Lint custom part TSX source against the pack's never-list. */
export function lintPartSourceNever(source: string, pack: Pack): string[] {
  const errors: string[] = [];
  const n = pack.never;
  if (n.lensFlare && /lens.?flare/i.test(source)) errors.push("never-lint: lens flare is forbidden");
  if (n.cameraShake && /cameraShake|shake\(/i.test(source)) errors.push("never-lint: camera shake is forbidden");
  if (n.glowGridFloor && /perspective\(.*rotateX\(.*grid/is.test(source)) errors.push("never-lint: glowing grid floor is forbidden");
  if (n.particles && /particleCount|confetti/i.test(source)) errors.push("never-lint: particles are forbidden for this pack");
  return errors;
}
