// Plan critic: runs on every beat plan (rule-based or Codex-written) before anything renders.
// Errors block the render (the planner gets one retry with the error list); warnings go to qa.json.
import { BeatPlan, type Job } from "../../contracts/engine_v1/schema";
import type { Pack } from "../packs/types";
import { makeGrounding, textSlots } from "./grounding";

export const THREE_D_PARTS = new Set(["glossy-3d", "globe-arcs", "exploded-view", "data-city", "size-lineup", "iso-cutaway", "turntable", "clay-diorama", "low-poly", "toybox"]);
export const MAX_3D_BEATS = 2;

export type Critique = { ok: boolean; errors: string[]; warnings: string[] };

export function critique(planIn: unknown, job: Job, pack: Pack, registry: Set<string>): Critique {
  const errors: string[] = [];
  const warnings: string[] = [];
  const parsed = BeatPlan.safeParse(planIn);
  if (!parsed.success) {
    return { ok: false, errors: parsed.error.issues.map((i) => `schema ${i.path.join(".")}: ${i.message}`), warnings };
  }
  const plan = parsed.data;
  const g = makeGrounding({
    script: job.script,
    brandTerms: [job.brand_kit.brand_name ?? "", ...job.brand_kit.glossary.map((t) => t.term)].filter(Boolean),
  });

  let threeD = 0;
  plan.beats.forEach((b, i) => {
    const tag = `beat ${b.id}`;
    if (i === 0 && b.from !== 0) errors.push(`${tag}: plan must start at 0`);
    if (i > 0 && Math.abs(b.from - plan.beats[i - 1].to) > 1e-3) errors.push(`${tag}: gap/overlap with previous beat`);
    if (b.to <= b.from) errors.push(`${tag}: empty beat`);
    if (!pack.layouts.includes(b.layout)) errors.push(`${tag}: layout "${b.layout}" not in pack ${pack.id}`);
    for (const p of b.parts) {
      if (!pack.parts.includes(p.part) && !registry.has(p.part)) errors.push(`${tag}: part "${p.part}" not in pack or client library`);
      if (THREE_D_PARTS.has(p.part)) threeD++;
      for (const t of textSlots(p.props)) for (const issue of g.check(t)) errors.push(`${tag}: ungrounded ${issue.reason} "${issue.token}" in ${p.part}`);
    }
    if (b.headline) {
      for (const issue of g.check(b.headline.text)) errors.push(`${tag}: ungrounded ${issue.reason} "${issue.token}" in headline`);
      const n = b.headline.text.split(/\s+/).length;
      if (n > 14) warnings.push(`${tag}: headline has ${n} words (aim for at most 12)`);
    }
    if (b.parts.length > 2) warnings.push(`${tag}: ${b.parts.length} parts; keep one focal point`);
    const dur = b.to - b.from;
    const timed = b.parts.flatMap((p) => JSON.stringify(p.props).match(/"at":/g) ?? []).length;
    if (dur > 3.5 && timed < 2 && !b.camera) warnings.push(`${tag}: ${dur.toFixed(1)} s with fewer than 2 timed changes and no camera move (visual change every 3 s)`);
    if (pack.never.crossfade && /cross-?fade|dissolve/i.test(b.transition_in)) errors.push(`${tag}: crossfade is on the pack's never-list`);
    for (const s of b.sfx) if (s.at < b.from - 0.05 || s.at > b.to + 0.05) errors.push(`${tag}: sfx ${s.cue} at ${s.at}s outside the beat`);
  });
  if (threeD > MAX_3D_BEATS) errors.push(`${threeD} 3D beats; at most ${MAX_3D_BEATS} per reel on KVM 2 (B1 cost)`);
  const last = plan.beats[plan.beats.length - 1];
  if (Math.abs(last.to - job.duration_s) > 0.05) errors.push(`plan ends at ${last.to}s but the job lasts ${job.duration_s}s`);
  return { ok: errors.length === 0, errors, warnings };
}
