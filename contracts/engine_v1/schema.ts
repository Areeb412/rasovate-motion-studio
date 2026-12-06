// Engine <-> Motion Studio contract, version engine_v1 (doc 29 section 4).
// zod is the source of truth; contracts/engine_v1/json/*.schema.json are exported for the Python engine.
import { z } from "zod";

export const CONTRACT_VERSION = "engine_v1";

const hex = z.string().regex(/^#[0-9A-Fa-f]{6}$/, "must be #RRGGBB");
const sec = z.number().min(0).max(600);

export const WordTime = z.object({ w: z.string().min(1), s: sec, e: sec }).refine((v) => v.e >= v.s, "word end before start");
export type WordTime = z.infer<typeof WordTime>;

export const Canvas = z.object({
  w: z.number().int().min(240).max(3840),
  h: z.number().int().min(240).max(3840),
  fps: z.literal(30).or(z.literal(25)).or(z.literal(24)).or(z.literal(60)).default(30),
});
export type Canvas = z.infer<typeof Canvas>;

export const Rect = z.object({ x0: z.number(), y0: z.number(), x1: z.number(), y1: z.number() });
export type Rect = z.infer<typeof Rect>;

/** Zones Motion Studio must keep free of important content, in canvas pixels. Read from the engine, never hard-coded in packs. */
export const SafeZones = z.object({
  source: z.enum(["engine", "fixture"]),
  margin_px: z.number().int().min(0).max(240).default(64),
  caption_band: Rect,
  platform: z.record(z.string(), z.array(Rect)).default({}),
});
export type SafeZones = z.infer<typeof SafeZones>;

export const GlossaryTerm = z.object({ term: z.string().min(1), spoken: z.array(z.string()).default([]) }).passthrough();

/** Mirrors the engine's BrandKitOverrides (styles/models.py) plus the asset paths the engine library resolves. */
export const BrandKit = z
  .object({
    brand_id: z.string().nullable().optional(),
    brand_name: z.string().default(""),
    primary_font: z.string().nullable().optional(),
    secondary_font: z.string().nullable().optional(),
    accent_color_hex: hex.nullable().optional(),
    background_color_hex: hex.nullable().optional(),
    text_color_hex: hex.nullable().optional(),
    logo_path: z.string().nullable().optional(),
    language: z.string().nullable().optional(),
    glossary: z.array(GlossaryTerm).default([]),
    image_gen: z.boolean().optional(),
    image_gen_cap: z.number().int().min(0).max(20).optional(),
  })
  .passthrough();
export type BrandKit = z.infer<typeof BrandKit>;

export const CutawaySlot = z.object({ from: sec, to: sec, hint: z.string().max(200).optional() }).refine((v) => v.to - v.from >= 3 && v.to - v.from <= 8, "cutaway must be 3-8 s");

export const Platform = z.enum(["instagram", "tiktok", "youtube_shorts", "linkedin", "facebook"]);

/** Job: engine (or Hermes via the engine) -> Motion Studio. */
export const Job = z.object({
  contract: z.literal(CONTRACT_VERSION).default(CONTRACT_VERSION),
  job_id: z.string().regex(/^[a-z0-9_-]{3,64}$/i),
  client_id: z.string().regex(/^[a-z0-9_-]{2,64}$/i),
  canvas: Canvas.default({ w: 1080, h: 1920, fps: 30 }),
  duration_s: z.number().positive().max(600),
  style_pack: z.string().min(1),
  pack_version: z.string().optional(),
  brand_kit: BrandKit.default({ brand_name: "", glossary: [] }),
  script: z.string().min(1),
  word_times: z.array(WordTime).min(1),
  language: z.string().default("en"),
  mode: z.enum(["full", "cutaways"]).default("full"),
  cutaway_slots: z.array(CutawaySlot).default([]),
  platforms: z.array(Platform).default(["instagram"]),
  safe_zones: SafeZones.optional(),
  profile: z.enum(["draft", "final"]).default("final"),
  /** client setting (rule 5): on by default; the brand kit / client settings can turn it off */
  image_gen: z.boolean().default(true),
  /** look snapshot (B2b look wizard); pinned into the plan hash */
  look: z.record(z.string(), z.unknown()).default({}),
  /** script approved by the client (Hermes hand-off); final renders refuse unapproved scripts */
  script_approved: z.boolean().default(false),
  voice_path: z.string().optional(),
});
export type Job = z.infer<typeof Job>;
export type JobInput = z.input<typeof Job>;

export const PartRef = z.object({
  part: z.string().regex(/^[a-z][a-z0-9-]{1,40}$/),
  props: z.record(z.string(), z.unknown()).default({}),
  /** only for a part the library does not have yet: what the builder pool should make (one or two sentences) */
  spec: z.string().max(400).optional(),
});
export type PartRef = z.infer<typeof PartRef>;

export const Sfx = z.object({ cue: z.string().min(1), at: sec, gain_db: z.number().min(-40).max(0).default(-18) });

export const BeatStyle = z.object({
  headlineScale: z.number().min(0.7).max(1.4).optional(),
  offsetY: z.number().min(-240).max(240).optional(),
});

export const Beat = z.object({
  id: z.number().int().min(1),
  from: sec,
  to: sec,
  words: z.string(),
  layout: z.string().min(1),
  parts: z.array(PartRef).default([]),
  headline: z.object({ text: z.string(), highlight: z.string().optional() }).optional(),
  camera: z.object({ move: z.string(), focus: z.string().optional() }).optional(),
  transition_in: z.string().default("cut"),
  sfx: z.array(Sfx).default([]),
  images: z.array(z.string()).default([]),
  notes: z.array(z.string()).default([]),
  style: BeatStyle.optional(),
});
export type Beat = z.infer<typeof Beat>;

export const BeatPlan = z.object({
  contract: z.literal(CONTRACT_VERSION).default(CONTRACT_VERSION),
  job_id: z.string(),
  style_pack: z.string(),
  pack_version: z.string().default("0"),
  canvas: Canvas,
  beats: z.array(Beat).min(1),
});
export type BeatPlan = z.infer<typeof BeatPlan>;

/** sfx_cues.json: the engine mixes these (Motion Studio never mixes audio). */
export const SfxCues = z.object({
  contract: z.literal(CONTRACT_VERSION).default(CONTRACT_VERSION),
  job_id: z.string(),
  cues: z.array(z.object({ t: sec, kind: z.string(), gain_db: z.number(), beat_id: z.number().int() })),
});
export type SfxCues = z.infer<typeof SfxCues>;

export const QaCheck = z.object({
  name: z.string(),
  beat: z.number().int().optional(),
  pass: z.boolean(),
  value: z.number().optional(),
  limit: z.number().optional(),
  detail: z.string().optional(),
});
export type QaCheck = z.infer<typeof QaCheck>;

export const QaReport = z.object({
  contract: z.literal(CONTRACT_VERSION).default(CONTRACT_VERSION),
  job_id: z.string(),
  pass: z.boolean(),
  checks: z.array(QaCheck),
});
export type QaReport = z.infer<typeof QaReport>;

/** Result manifest returned to the engine (paths relative to the job folder). */
export const JobResult = z.object({
  contract: z.literal(CONTRACT_VERSION).default(CONTRACT_VERSION),
  job_id: z.string(),
  status: z.enum(["done", "failed", "needs_review"]),
  motion_mp4: z.string(),
  beats_json: z.string(),
  sfx_cues_json: z.string(),
  qa_json: z.string(),
  stills: z.array(z.string()),
  duration_s: z.number(),
  frames: z.number().int(),
  cutaways: z.array(z.object({ from: sec, to: sec, mp4: z.string() })).default([]),
  usage: z.object({ codex_runs: z.number().int(), image_calls: z.number().int(), cache_hits: z.number().int() }),
});
export type JobResult = z.infer<typeof JobResult>;

export const SCHEMAS = { Job, BeatPlan, SfxCues, QaReport, JobResult, SafeZones, BrandKit } as const;
