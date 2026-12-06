// Codex scene-director planner: Codex fills layout/parts/headline/transition per beat; timings stay ours (from word times).
// The result goes through the same plan critic; the runner gives it one retry with the critic's errors.
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { BeatPlan, PartRef, Sfx, type Job } from "../../contracts/engine_v1/schema";
import type { Pack } from "../packs/types";
import type { Planner, RunContext } from "../jobs/runner";
import { runCodex } from "../build/codex";
import { planBeats } from "./beats";
import { sceneForBeat } from "./scene";

const PART_PURPOSE: Record<string, string> = {
  "icon-cards": "1-3 icon cards popping in on their word; props {items:[{icon (lucide name), at}], variant?: 'cards'|'badge'}",
  stat: "a spoken number shown big with a short label; props {value (from the words), label?, at}",
  steps: "an ordinal chip (First/Next/Then) + icon + keyword; props {chip, label?, icon?, at}",
  checklist: "items tick in on their word; props {items:[{label, at}]}",
  phone: "phone mock-up with rows filling in; props {at}",
  flow: "boxes joined by arrows that draw on; props {nodes:[{label, at}]}",
  "hero-image": "a generated illustration (no text) that pops in; props {prompt (what to draw, no text, no people), at}",
};

const DirectorBeat = z.object({
  id: z.number().int(),
  layout: z.string(),
  parts: z.array(PartRef).max(2).default([]),
  headline: z.object({ text: z.string(), highlight: z.string().optional() }).optional(),
  camera: z.object({ move: z.string(), focus: z.string().optional() }).optional(),
  transition_in: z.string().default("cut"),
  sfx: z.array(Sfx.omit({ at: true }).extend({ at: z.number().min(0) })).default([]),
});
const DirectorOut = z.object({ beats: z.array(DirectorBeat).min(1) });

export function directorPrompt(root: string, job: Job, pack: Pack, critiqueErrors?: string[]): string {
  const beats = planBeats(job.word_times, { duration: job.duration_s });
  const request = {
    beats: beats.map((b) => ({ id: b.id, words: b.text, start: b.from, end: b.to, word_times: job.word_times.slice(b.first, b.last + 1).map((w) => ({ w: w.w, at: +(w.s - b.from).toFixed(2) })) })),
    pack: { id: pack.id, family: pack.family, suits: pack.suits, layouts: pack.layouts, parts: pack.parts.map((p) => ({ name: p, purpose: PART_PURPOSE[p] ?? p })), transitions: pack.motion.transitions, never: pack.never },
    brand: { name: job.brand_kit.brand_name, terms: job.brand_kit.glossary.map((g) => g.term), tone: (job.look as Record<string, unknown>).tone ?? null },
    language: job.language,
    image_gen: job.image_gen,
    previous_critic_errors: critiqueErrors ?? [],
  };
  return [fs.readFileSync(path.join(root, "skills/scene-director/SKILL.md"), "utf8"), "", "## Request", "```json", JSON.stringify(request, null, 1), "```"].join("\n");
}

export const codexPlanner: Planner = async (job, pack, ctx: RunContext, critiqueErrors) => {
  const res = await runCodex({ prompt: directorPrompt(ctx.root, job, pack, critiqueErrors), expect: ["plan.json"], jobId: job.job_id, purpose: critiqueErrors ? "scene-director:retry" : "scene-director", timeoutMs: 600_000 }, ctx.ledger);
  const out = DirectorOut.parse(JSON.parse(fs.readFileSync(res.files["plan.json"], "utf8")));
  const timed = planBeats(job.word_times, { duration: job.duration_s });
  const byId = new Map(out.beats.map((b) => [b.id, b]));
  return BeatPlan.parse({
    job_id: job.job_id,
    style_pack: pack.id,
    pack_version: pack.version,
    canvas: job.canvas,
    beats: timed.map((t, i) => {
      const d = byId.get(t.id);
      const fallback = sceneForBeat(t, job.word_times, pack, i, timed.length);
      if (!d) return fallback; // Codex skipped a beat: the rule planner fills it
      return {
        ...fallback,
        layout: d.layout,
        parts: d.parts,
        headline: d.headline ?? fallback.headline,
        camera: d.camera,
        transition_in: i === 0 ? "cut" : d.transition_in,
        sfx: d.sfx.map((s) => ({ ...s, at: +(t.from + s.at).toFixed(3) })),
      };
    }),
  });
};
