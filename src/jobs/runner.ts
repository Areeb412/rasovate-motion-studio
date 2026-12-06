// Job runner (doc 29 s5): validate -> plan (+critic) -> parts (builder pool) -> assets -> render chunks -> join -> QA
// -> stills -> outputs. Every stage is checkpointed; a resumed job skips finished stages with unchanged inputs, and
// the beat cache means a revised plan re-renders only the beats that changed.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { Job, BeatPlan, SafeZones, QaReport, SfxCues, JobResult, type JobInput, type QaCheck } from "../../contracts/engine_v1/schema";
import safeZonesFixture from "../../contracts/engine_v1/fixtures/safe_zones_1080x1920.json";
import { loadPack } from "../packs/load";
import type { Pack } from "../packs/types";
import { planScenes } from "../plan/scene";
import { critique } from "../plan/critic";
import { contentArea } from "../plan/zones";
import { formatOf, overlaysFor, zonesFor } from "../plan/formats";
import { resolveLook } from "../plan/look";
import { applyBrain, readRules } from "../plan/brain";
import { resolvePlanMedia } from "../assets/media";
import { RemotionRenderer } from "../render/remotion";
import type { Renderer } from "../render/renderer";
import { renderChunks, joinChunks, type ChunkResult } from "../render/chunks";
import { analyzeProbes } from "../qa/analyze";
import { frameChecks, freezeCheck, sharpnessCheck } from "../qa/media";
import { beatFrames } from "../remotion/reel/frames";
import { Checkpoints } from "./state";
import { UsageLedger } from "./ledger";
import { codeHash, readJson, sha, writeJson } from "./util";
import { partNamesNode } from "../build/registry_node";

export type Planner = (job: Job, pack: Pack, ctx: RunContext, critiqueErrors?: string[]) => Promise<BeatPlan>;
export type PartsStep = (plan: BeatPlan, pack: Pack, ctx: RunContext) => Promise<{ built: string[]; failed: string[] }>;
export type AssetsStep = (plan: BeatPlan, job: Job, pack: Pack, ctx: RunContext) => Promise<{ plan: BeatPlan; images: number; fallbacks: string[] }>;

export type RunOptions = {
  root?: string;
  jobsDir?: string;
  cacheDir?: string;
  renderer?: Renderer;
  planner?: Planner;
  parts?: PartsStep;
  assets?: AssetsStep;
  /** a plan supplied by Hermes (scene-director) or by motion_revise_beat; still goes through the critic */
  plan?: BeatPlan;
  concurrency?: number;
  onProgress?: (msg: string) => void;
};

export type RunContext = { dir: string; ledger: UsageLedger; registry: Set<string>; log: (m: string) => void; root: string };

export const rulePlanner: Planner = async (job, pack) => planScenes(job, pack);

export function jobDir(jobsDir: string, job: Pick<Job, "client_id" | "job_id">): string {
  return path.join(jobsDir, job.client_id, job.job_id);
}

export async function runJob(input: JobInput, o: RunOptions = {}): Promise<JobResult> {
  const root = o.root ?? process.cwd();
  const jobsDir = o.jobsDir ?? path.join(root, "jobs");
  const cacheDir = o.cacheDir ?? path.join(root, "cache", "beats");
  const job = Job.parse(input);
  const dir = jobDir(jobsDir, job);
  fs.mkdirSync(dir, { recursive: true });
  const cp = new Checkpoints(dir, job.job_id);
  const log = o.onProgress ?? (() => undefined);
  const ledger = new UsageLedger(path.join(jobsDir, job.client_id, "usage_ledger.jsonl"));
  const basePack = loadPack(job.style_pack, root);
  const hasLook = Object.keys(job.look ?? {}).length > 0;
  const looked = hasLook ? resolveLook(job, basePack) : null;
  const effectiveCanvas = looked && "format" in job.look ? looked.canvas : job.canvas;
  const effectiveJob: Job = effectiveCanvas === job.canvas ? job : { ...job, canvas: effectiveCanvas };
  const rules = readRules(root, job.client_id);
  const { pack } = applyBrain(looked ? looked.pack : basePack, effectiveJob, rules);
  const registry = new Set([...pack.parts, ...partNamesNode(root)]);
  const ctx: RunContext = { dir, ledger, registry, log, root };
  const refZones = SafeZones.parse(effectiveJob.safe_zones ?? safeZonesFixture);
  const fmt = formatOf(effectiveJob.canvas);
  const zones = zonesFor(refZones, { w: 1080, h: 1920 }, effectiveJob.canvas, fmt);
  const activePlatforms = overlaysFor(fmt, effectiveJob.platforms);
  const fps = effectiveJob.profile === "draft" ? 15 : effectiveJob.canvas.fps;
  const area = contentArea(effectiveJob.canvas, zones, activePlatforms);

  if (effectiveJob.profile === "final" && !effectiveJob.script_approved) throw new Error("final render refused: the script is not approved (Hermes script-approval hand-off)");

  // 1. validate
  await cp.run("validate", sha(effectiveJob), async () => writeJson(path.join(dir, "job.json"), effectiveJob), () => undefined);

  // 2. plan + critic (one retry with the critic's errors)
  const planner = o.planner ?? rulePlanner;
  const planHash = sha({ job: effectiveJob, pack, given: o.plan ?? null, look: effectiveJob.look, rules });
  const plan = await cp.run(
    "plan",
    planHash,
    async () => {
      let p = o.plan ?? (await planner(effectiveJob, pack, ctx));
      let c = critique(p, effectiveJob, pack, registry);
      if (!c.ok && !o.plan) {
        log(`plan critic: ${c.errors.length} errors, replanning once`);
        p = await planner(effectiveJob, pack, ctx, c.errors);
        c = critique(p, effectiveJob, pack, registry);
      }
      writeJson(path.join(dir, "critic.json"), c);
      if (!c.ok) throw new Error(`plan rejected by critic: ${c.errors.slice(0, 5).join("; ")}`);
      const parsed = BeatPlan.parse(p);
      writeJson(path.join(dir, "plan.json"), parsed);
      return parsed;
    },
    () => BeatPlan.parse(readJson(path.join(dir, "plan.json"))),
  );

  // 3. parts: builder pool writes any part the plan needs that the library does not have
  const missing = [...new Set(plan.beats.flatMap((b) => b.parts.map((p) => p.part)))].filter((p) => !registry.has(p));
  await cp.run("parts", sha({ missing }), async () => {
    if (!missing.length) return;
    if (!o.parts) throw new Error(`parts missing and no builder pool configured: ${missing.join(", ")}`);
    const r = await o.parts(plan, pack, ctx);
    cp.info("parts", r);
    if (r.failed.length) throw new Error(`builder pool failed: ${r.failed.join(", ")}`);
  }, () => undefined);

  // 4. assets (named client media + cut-outs, then Codex images); falls back to procedural/icon versions when off or capped
  const finalPlan = await cp.run(
    "assets",
    sha({ plan, image_gen: effectiveJob.image_gen }),
    async () => {
      const med = resolvePlanMedia(root, plan, effectiveJob);
      let nextPlan = med.plan;
      let images = 0;
      let fallbacks: string[] = [];
      if (o.assets) {
        const r = await o.assets(nextPlan, effectiveJob, pack, ctx);
        nextPlan = r.plan;
        images = r.images;
        fallbacks = r.fallbacks;
      }
      if (med.used.length || o.assets) {
        cp.info("assets", { images, media: med.used.length, fallbacks });
        writeJson(path.join(dir, "plan.assets.json"), nextPlan);
      }
      return nextPlan;
    },
    () => (fs.existsSync(path.join(dir, "plan.assets.json")) ? BeatPlan.parse(readJson(path.join(dir, "plan.assets.json"))) : plan),
  );

  // 5. render beats (cached per beat)
  const renderer = o.renderer ?? new RemotionRenderer({ entryPoint: path.join(root, "src/remotion/index.ts"), publicDir: path.join(root, "public") });
  let chunks: ChunkResult[] = [];
  const renderHash = sha({ code: codeHash(root), finalPlan, zones, platforms: activePlatforms, profile: effectiveJob.profile, pack });
  await cp.run(
    "render",
    renderHash,
    async () => {
      chunks = await renderChunks(renderer, { plan: finalPlan, words: effectiveJob.word_times, pack, zones, platforms: activePlatforms, profile: effectiveJob.profile, cacheDir, workDir: path.join(dir, "chunks"), concurrency: o.concurrency }, (c) =>
        log(`beat ${c.beat}: ${c.cached ? "cache hit" : `${(c.ms / 1000).toFixed(1)} s`}`),
      );
      writeJson(path.join(dir, "chunks.json"), chunks.map(({ probes, ...c }) => ({ ...c, probes: probes.length })));
      return chunks;
    },
    () => [],
  );
  if (!chunks.length) {
    // resumed after render: reload chunk list (probes come back from the cache files)
    chunks = await renderChunks(renderer, { plan: finalPlan, words: effectiveJob.word_times, pack, zones, platforms: activePlatforms, profile: effectiveJob.profile, cacheDir, workDir: path.join(dir, "chunks"), concurrency: o.concurrency });
  }
  const totalFrames = chunks.reduce((n, c) => n + c.frames, 0);
  const motion = path.join(dir, "motion.mp4");

  // 6. join
  await cp.run("join", sha({ renderHash, n: chunks.length }), async () => joinChunks(chunks, motion, totalFrames), () => undefined);

  // 7. QA
  const qa = await cp.run(
    "qa",
    sha({ renderHash, v: 3 }),
    async () => {
      const probes = chunks.flatMap((c) => c.probes);
      const checks: QaCheck[] = [
        ...analyzeProbes({ job: effectiveJob, plan: finalPlan, pack, area, fps, probes, canvas: { w: effectiveJob.canvas.w, h: effectiveJob.canvas.h } }),
        ...frameChecks(motion, totalFrames, fps, { w: Math.round(effectiveJob.canvas.w * (effectiveJob.profile === "draft" ? 0.5 : 1)), h: Math.round(effectiveJob.canvas.h * (effectiveJob.profile === "draft" ? 0.5 : 1)) }),
        freezeCheck(motion, 3),
      ];
      const report = QaReport.parse({ job_id: effectiveJob.job_id, pass: checks.every((c) => c.pass), checks });
      writeJson(path.join(dir, "qa.json"), report);
      return report;
    },
    () => QaReport.parse(readJson(path.join(dir, "qa.json"))),
  );

  // 8. stills: three per beat from the joined video (no extra renders): beat_NN_{a,b,c}.png at 25/60/95 %
  const stillsDir = path.join(dir, "stills");
  const stills = await cp.run(
    "stills",
    sha({ renderHash }),
    async () => {
      fs.mkdirSync(stillsDir, { recursive: true });
      const picks: { f: number; name: string }[] = [];
      for (const b of finalPlan.beats) {
        const { start, duration } = beatFrames(b, fps);
        ["a", "b", "c"].forEach((tag, k) => picks.push({ f: start + Math.min(duration - 1, Math.round(duration * [0.25, 0.6, 0.95][k])), name: `beat_${String(b.id).padStart(2, "0")}_${tag}.png` }));
      }
      const sel = picks.map((p) => `eq(n\\,${p.f})`).join("+");
      execFileSync("ffmpeg", ["-v", "error", "-y", "-i", motion, "-vf", `select=${sel}`, "-vsync", "0", path.join(stillsDir, "tmp_%04d.png")]);
      const tmp = fs.readdirSync(stillsDir).filter((f) => f.startsWith("tmp_")).sort();
      tmp.forEach((t, i) => fs.renameSync(path.join(stillsDir, t), path.join(stillsDir, picks[i].name)));
      // sharpness gate on the hero (first) beat's headline region
      const hero = finalPlan.beats[0];
      const f = beatFrames(hero, fps).start + Math.round(beatFrames(hero, fps).duration * 0.95);
      if (effectiveJob.profile === "final") {
        const still = path.join(stillsDir, "hero_native.png");
        await renderer.renderStill({ compositionId: "MotionReel", inputProps: { plan: finalPlan, words: effectiveJob.word_times, pack, zones, platforms: activePlatforms }, frame: f, outFile: still });
        const s = sharpnessCheck(path.join(root, ".venv-cutout/bin/python"), still, [area.x, area.y, area.x + area.w, Math.min(area.y + 420, area.y + area.h)], motion, f, hero.id);
        const report = QaReport.parse({ ...qa, checks: [...qa.checks, s], pass: qa.pass && s.pass });
        writeJson(path.join(dir, "qa.json"), report);
      }
      return picks.map((p) => path.join("stills", p.name));
    },
    () => fs.readdirSync(stillsDir).filter((f) => f.startsWith("beat_")).sort().map((f) => path.join("stills", f)),
  );

  // 9. outputs for the engine
  const result = await cp.run(
    "outputs",
    sha({ renderHash, stills }),
    async () => {
      const finalQa = QaReport.parse(readJson(path.join(dir, "qa.json")));
      const beatsOut = { ...finalPlan, fps, frames: finalPlan.beats.map((b) => ({ id: b.id, ...beatFrames(b, fps) })) };
      writeJson(path.join(dir, "beats.json"), beatsOut);
      const cues = SfxCues.parse({ job_id: job.job_id, cues: finalPlan.beats.flatMap((b) => b.sfx.map((s) => ({ t: s.at, kind: s.cue, gain_db: s.gain_db, beat_id: b.id }))) });
      writeJson(path.join(dir, "sfx_cues.json"), cues);
      const res = JobResult.parse({
        job_id: job.job_id,
        status: finalQa.pass ? "done" : "needs_review",
        motion_mp4: "motion.mp4",
        beats_json: "beats.json",
        sfx_cues_json: "sfx_cues.json",
        qa_json: "qa.json",
        stills,
        duration_s: totalFrames / fps,
        frames: totalFrames,
        usage: { codex_runs: ledger.count("codex_run", job.job_id), image_calls: ledger.count("image_call", job.job_id), cache_hits: chunks.filter((c) => c.cached).length },
      });
      writeJson(path.join(dir, "result.json"), res);
      return res;
    },
    () => JobResult.parse(readJson(path.join(dir, "result.json"))),
  );
  cp.finish(result.status === "done" ? "done" : "needs_review");
  if (!o.renderer) await renderer.close();
  return result;
}
