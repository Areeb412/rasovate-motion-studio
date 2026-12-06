// One domain layer behind REST, MCP and CLI (ReelFactory RF-F012 class: every operation is available on all three).
import fs from "node:fs";
import path from "node:path";
import { Job, BeatPlan, type JobInput } from "../contracts/engine_v1/schema";
import previewFixture from "../contracts/engine_v1/fixtures/job_30s.json";
import { listPacks, loadPack, saveVariant } from "./packs/load";
import { compileVariant, type Sliders, type StyleDnaLite } from "./packs/builder";
import { readLibrary, CORE_PART_NAMES } from "./build/registry_node";
import { jobDir, runJob, type RunOptions } from "./jobs/runner";
import { reviseBeat, undo as undoBeat, readHistory } from "./jobs/revise";
import { buildCovers } from "./jobs/covers";
import { readRules, saveRule as saveBrainRule, type StyleRule } from "./plan/brain";
import { Checkpoints } from "./jobs/state";
import type { JobQueue, QueueItem } from "./jobs/queue";
import { readJson, sha, writeJson } from "./jobs/util";
import { AnimatedOfferSpec, CarouselSpec, SinglePostSpec, type AnimatedOfferSpecInput, type CarouselSpecInput, type SinglePostSpecInput } from "./stills/schema";
import { renderAnimatedOffer, renderCarousel as runCarouselRender, renderSinglePost as runPostRender } from "./stills/render";

export type ServiceConfig = { root: string; jobsDir: string; queue: JobQueue; runOptions?: Partial<RunOptions> };

export class MotionService {
  constructor(readonly cfg: ServiceConfig) {}

  private dirFor(jobId: string): string {
    const idx = path.join(this.cfg.jobsDir, "index.json");
    const map = fs.existsSync(idx) ? readJson<Record<string, string>>(idx) : {};
    const client = map[jobId];
    if (!client) throw new Error(`unknown job ${jobId}`);
    return path.join(this.cfg.jobsDir, client, jobId);
  }

  /** motion_create / POST /jobs */
  async create(input: JobInput): Promise<{ job_id: string; status: string }> {
    const job = Job.parse(input);
    loadPack(job.style_pack, this.cfg.root); // fail fast on an unknown pack
    const dir = jobDir(this.cfg.jobsDir, job);
    fs.mkdirSync(dir, { recursive: true });
    writeJson(path.join(dir, "job.request.json"), job);
    const idx = path.join(this.cfg.jobsDir, "index.json");
    const map = fs.existsSync(idx) ? readJson<Record<string, string>>(idx) : {};
    map[job.job_id] = job.client_id;
    writeJson(idx, map);
    await this.cfg.queue.add({ kind: "render", job_id: job.job_id, client_id: job.client_id, payload: null });
    return { job_id: job.job_id, status: "queued" };
  }

  /** queue worker */
  async handle(item: QueueItem): Promise<unknown> {
    if (item.kind === "carousel") return runCarouselRender(item.payload as CarouselSpecInput, { root: this.cfg.root, outRoot: path.join(this.cfg.jobsDir, "_stills") });
    if (item.kind === "post") return runPostRender(item.payload as SinglePostSpecInput, { root: this.cfg.root, outRoot: path.join(this.cfg.jobsDir, "_stills") });
    if (item.kind === "offer") return renderAnimatedOffer(item.payload as AnimatedOfferSpecInput, { root: this.cfg.root, outRoot: path.join(this.cfg.jobsDir, "_stills") });
    const dir = this.dirFor(item.job_id);
    const job = Job.parse(readJson(path.join(dir, "job.request.json")));
    if (item.kind === "cutaway" || job.mode === "cutaways") return this.runCutaways(job);
    if (item.kind === "stills") return this.runStills(job, (item.payload as { frames?: number[] } | null)?.frames);
    if (item.kind === "covers") return buildCovers(this.cfg.root, dir);
    const given = fs.existsSync(path.join(dir, "plan.override.json")) ? BeatPlan.parse(readJson(path.join(dir, "plan.override.json"))) : undefined;
    return runJob(job, { root: this.cfg.root, jobsDir: this.cfg.jobsDir, ...this.cfg.runOptions, plan: given ?? this.cfg.runOptions?.plan });
  }

  /** motion_render_cutaway: 3-8 s inserts for a footage edit (doc 28 type B), same contract, one mp4 per slot */
  async cutaway(input: JobInput) {
    const job = Job.parse({ ...input, mode: "cutaways" });
    if (!job.cutaway_slots.length) throw new Error("cutaway_slots required");
    return this.create(job);
  }

  private async runCutaways(job: Job) {
    const out: { from: number; to: number; mp4: string; qa_pass: boolean }[] = [];
    for (const [n, slot] of job.cutaway_slots.entries()) {
      const words = job.word_times.filter((w) => w.s >= slot.from - 1e-6 && w.e <= slot.to + 1e-6).map((w) => ({ w: w.w, s: +(w.s - slot.from).toFixed(3), e: +(w.e - slot.from).toFixed(3) }));
      if (!words.length) throw new Error(`cutaway ${n + 1}: no spoken words between ${slot.from} and ${slot.to}`);
      const sub = { ...job, mode: "full" as const, cutaway_slots: [], job_id: `${job.job_id}_cut${n + 1}`, duration_s: +(slot.to - slot.from).toFixed(3), word_times: words, script: words.map((w) => w.w).join(" ") };
      const res = await runJob(sub, { root: this.cfg.root, jobsDir: this.cfg.jobsDir, ...this.cfg.runOptions });
      out.push({ from: slot.from, to: slot.to, mp4: path.join(jobDir(this.cfg.jobsDir, sub), res.motion_mp4), qa_pass: res.status === "done" });
    }
    writeJson(path.join(jobDir(this.cfg.jobsDir, job), "cutaways.json"), out);
    new Checkpoints(jobDir(this.cfg.jobsDir, job), job.job_id).finish(out.every((c) => c.qa_pass) ? "done" : "needs_review");
    return out;
  }

  /** motion_render_stills: native-resolution PNG stills of chosen frames (default: each beat at 60 %), no video encode */
  async renderStills(jobId: string, frames?: number[]) {
    const dir = this.dirFor(jobId);
    await this.cfg.queue.add({ kind: "stills", job_id: jobId, client_id: path.basename(path.dirname(dir)), payload: { frames } });
    return { job_id: jobId, status: "queued" };
  }

  private async runStills(job: Job, frames?: number[]) {
    const { RemotionRenderer } = await import("./render/remotion");
    const { SafeZones } = await import("../contracts/engine_v1/schema");
    const fixture = (await import("../contracts/engine_v1/fixtures/safe_zones_1080x1920.json")).default;
    const { beatFrames } = await import("./remotion/reel/frames");
    const dir = jobDir(this.cfg.jobsDir, job);
    const plan = BeatPlan.parse(readJson(path.join(dir, "plan.json")));
    const pack = loadPack(job.style_pack, this.cfg.root);
    const zones = SafeZones.parse(job.safe_zones ?? fixture);
    const fps = job.canvas.fps;
    const picks = frames ?? plan.beats.map((b) => beatFrames(b, fps).start + Math.round(beatFrames(b, fps).duration * 0.6));
    const r = new RemotionRenderer({ entryPoint: path.join(this.cfg.root, "src/remotion/index.ts"), publicDir: path.join(this.cfg.root, "public") });
    const outDir = path.join(dir, "stills_native");
    fs.mkdirSync(outDir, { recursive: true });
    const files: string[] = [];
    try {
      for (const f of picks) {
        const file = path.join(outDir, `frame_${String(f).padStart(5, "0")}.png`);
        await r.renderStill({ compositionId: "MotionReel", inputProps: { plan, words: job.word_times, pack, zones, platforms: job.platforms }, frame: f, outFile: file });
        files.push(file);
      }
    } finally {
      await r.close();
    }
    writeJson(path.join(outDir, "index.json"), files.map((f) => path.basename(f)));
    return files;
  }

  /** motion_status / GET /jobs/:id */
  status(jobId: string) {
    const dir = this.dirFor(jobId);
    const st = new Checkpoints(dir, jobId).state;
    const result = fs.existsSync(path.join(dir, "result.json")) ? readJson(path.join(dir, "result.json")) : null;
    const done = Object.values(st.stages).filter((s) => s?.status === "done").length;
    return { job_id: jobId, status: st.status, stage: st.stage, progress: +(done / 9).toFixed(2), stages: st.stages, result };
  }

  /** motion_get_plan / GET /jobs/:id/plan */
  plan(jobId: string) {
    const f = path.join(this.dirFor(jobId), "plan.json");
    if (!fs.existsSync(f)) throw new Error("plan not ready");
    const critic = path.join(this.dirFor(jobId), "critic.json");
    return { plan: readJson(f), critic: fs.existsSync(critic) ? readJson(critic) : null };
  }

  /** motion_stills / GET /jobs/:id/stills */
  stills(jobId: string) {
    const dir = this.dirFor(jobId);
    const s = path.join(dir, "stills");
    return { dir: s, files: fs.existsSync(s) ? fs.readdirSync(s).filter((f) => f.endsWith(".png")).sort() : [] };
  }

  /** DELETE /jobs/:id */
  async cancel(jobId: string) {
    const removed = await this.cfg.queue.cancel(jobId);
    new Checkpoints(this.dirFor(jobId), jobId).cancel();
    return { job_id: jobId, cancelled: true, removed_from_queue: removed };
  }

  /** motion_list_packs */
  packs() {
    return listPacks(this.cfg.root).map((p) => ({ id: p.id, version: p.version, name: p.name, family: p.family, suits: p.suits, layouts: p.layouts, parts: p.parts }));
  }

  /** motion_list_parts(pack?, tag?) */
  parts(pack?: string, tag?: string) {
    const lib = readLibrary(this.cfg.root).filter((e) => !tag || e.tags?.includes(tag));
    const core = pack ? loadPack(pack, this.cfg.root).parts : [...CORE_PART_NAMES];
    return { core, library: lib.map((e) => ({ name: e.name, client_id: e.client_id, tags: e.tags ?? [], approved: e.approved })) };
  }

  /** motion_revise_beat / POST /jobs/:id/beats/:beat/notes */
  async revise(jobId: string, beat: number, note: string) {
    const dir = this.dirFor(jobId);
    const out = reviseBeat(this.cfg.root, dir, beat, note);
    if (out.critic.ok) {
      const clientId = path.basename(path.dirname(dir));
      await this.cfg.queue.add({ kind: "revise", job_id: jobId, client_id: clientId, payload: { beat, note, version: out.version } });
    }
    return { job_id: jobId, ...out, status: out.critic.ok ? "queued" : "rejected" };
  }

  /** motion_undo / POST /jobs/:id/undo */
  async undo(jobId: string) {
    const dir = this.dirFor(jobId);
    const out = undoBeat(dir);
    const clientId = path.basename(path.dirname(dir));
    await this.cfg.queue.add({ kind: "revise", job_id: jobId, client_id: clientId, payload: { undo: true, version: out.version } });
    return { job_id: jobId, ...out, status: "queued" };
  }

  /** motion_history / GET /jobs/:id/history */
  history(jobId: string) {
    return { job_id: jobId, history: readHistory(this.dirFor(jobId)) };
  }

  /** motion_style_preview / POST /styles/preview: compile bounded sliders into a pack variant and queue a 5 s preview render */
  async stylePreview(packId: string, sliders: Partial<Sliders> = {}, dna?: StyleDnaLite) {
    const base = loadPack(packId, this.cfg.root);
    const variant = compileVariant(base, sliders, dna);
    saveVariant(variant, this.cfg.root);
    const baseJob = Job.parse(previewFixture);
    const words = baseJob.word_times.filter((w) => w.e <= 5.0);
    const previewJobId = `prev_${variant.id.replace(/[^a-z0-9_-]/gi, "_")}`.slice(0, 64);
    await this.create({
      ...baseJob,
      job_id: previewJobId,
      client_id: "preview",
      style_pack: variant.id,
      duration_s: 5,
      word_times: words,
      script: words.map((w) => w.w).join(" "),
      profile: "final",
      script_approved: true,
      image_gen: false,
    });
    return { variant_id: variant.id, job_id: previewJobId, status: "queued", pack: variant };
  }

  /** motion_clone_style / POST /styles/clone (doc 29 s6): compile a Reference Lab Style DNA into a pack variant (closeness 0.8) + 5 s preview */
  async cloneStyle(dna: StyleDnaLite, basePack = "core-flat", sliders: Partial<Sliders> = {}) {
    return this.stylePreview(basePack, { ...sliders, closeness: sliders.closeness ?? 0.8 }, dna);
  }

  /** motion_build_covers / POST /jobs/:id/covers: render hero beat covers at all platform sizes */
  async covers(jobId: string) {
    const dir = this.dirFor(jobId);
    const clientId = path.basename(path.dirname(dir));
    await this.cfg.queue.add({ kind: "covers", job_id: jobId, client_id: clientId, payload: null });
    return { job_id: jobId, status: "queued" };
  }

  /** motion_repurpose / POST /jobs/:id/repurpose (RP-P25): reel -> editable carousel draft (with origin link, ready for B6) + covers */
  async repurpose(jobId: string) {
    const dir = this.dirFor(jobId);
    const planFile = path.join(dir, fs.existsSync(path.join(dir, "plan.override.json")) ? "plan.override.json" : "plan.json");
    if (!fs.existsSync(planFile)) throw new Error("plan not ready");
    const plan = BeatPlan.parse(readJson(planFile));
    const hookWords = (plan.beats[0]?.headline?.text ?? plan.beats[0]?.words ?? "").split(/\s+/).slice(0, 8).join(" ");
    const draft = {
      origin: { job_id: jobId, style_pack: plan.style_pack, plan_hash: sha(plan) },
      status: "draft_for_review",
      slides: [
        { index: 1, role: "hook", headline: hookWords, beat_id: plan.beats[0]?.id ?? 1 },
        ...plan.beats.slice(1).map((b, i) => ({ index: i + 2, role: i === plan.beats.length - 2 ? "cta" : "value", headline: b.headline?.text ?? b.words, beat_id: b.id, parts: b.parts })),
      ],
    };
    const outFile = path.join(dir, "repurpose", "carousel_draft.json");
    writeJson(outFile, draft);
    await this.covers(jobId);
    return { job_id: jobId, carousel_draft: path.relative(dir, outFile), slide_count: draft.slides.length, covers_status: "queued", draft };
  }

  /** motion_save_rule / POST /clients/:client/rules */
  saveRule(clientId: string, rule: StyleRule, source = "chat") {
    return saveBrainRule(this.cfg.root, clientId, rule, source);
  }

  /** motion_list_rules / GET /clients/:client/rules */
  rules(clientId: string) {
    return { client_id: clientId, rules: readRules(this.cfg.root, clientId) };
  }

  /** motion_render_carousel / POST /stills/carousel (B6): render multi-slide carousel (PNG + LinkedIn PDF + contact sheet + optional MP4) */
  async renderCarousel(specIn: CarouselSpecInput) {
    const spec = CarouselSpec.parse(specIn);
    loadPack(spec.style_pack, this.cfg.root);
    await this.cfg.queue.add({ kind: "carousel", job_id: spec.id, client_id: spec.client_id, payload: spec });
    return { id: spec.id, grammar: spec.grammar, aspect: spec.aspect, slide_count: spec.slides.length, status: "queued" };
  }

  /** motion_render_post / POST /stills/post (B6): render static single post (8 types) */
  async renderPost(specIn: SinglePostSpecInput) {
    const spec = SinglePostSpec.parse(specIn);
    loadPack(spec.style_pack, this.cfg.root);
    await this.cfg.queue.add({ kind: "post", job_id: spec.id, client_id: spec.client_id, payload: spec });
    return { id: spec.id, type: spec.type, aspect: spec.aspect, status: "queued" };
  }

  /** motion_render_offer / POST /stills/offer (B6): render animated offer / Black Friday post (7 types) */
  async renderOffer(specIn: AnimatedOfferSpecInput) {
    const spec = AnimatedOfferSpec.parse(specIn);
    loadPack(spec.style_pack, this.cfg.root);
    await this.cfg.queue.add({ kind: "offer", job_id: spec.id, client_id: spec.client_id, payload: spec });
    return { id: spec.id, type: spec.type, aspect: spec.aspect, status: "queued" };
  }

  health() {
    return { ok: true, service: "motion-studio", contract: "engine_v1", renderer: "remotion", packs: this.packs().length, licence: fs.existsSync(path.join(this.cfg.root, "state/licence_status.json")) ? readJson(path.join(this.cfg.root, "state/licence_status.json")) : null };
  }
}

/** The operations every front end must expose (checked by tests/unit/surfaces.test.ts). */
export const OPERATIONS = ["create", "status", "plan", "stills", "cancel", "packs", "parts", "health", "cutaway", "renderStills", "revise", "undo", "history", "stylePreview", "cloneStyle", "covers", "repurpose", "saveRule", "rules", "renderCarousel", "renderPost", "renderOffer"] as const;
