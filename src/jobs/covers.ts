// Cover builder (RF-F040): the hero beat re-laid-out natively for each platform size, rendered as a still at the frame
// where the whole hook headline is on screen. Text stays live HTML text (sharp at every size), never a crop of the reel.
import fs from "node:fs";
import path from "node:path";
import { BeatPlan, Job, SafeZones } from "../../contracts/engine_v1/schema";
import safeZonesFixture from "../../contracts/engine_v1/fixtures/safe_zones_1080x1920.json";
import { loadPack } from "../packs/load";
import { RemotionRenderer } from "../render/remotion";
import type { Renderer } from "../render/renderer";
import { canvasFor, zonesFor, overlaysFor, type Format } from "../plan/formats";
import { beatFrames } from "../remotion/reel/frames";
import { readJson, writeJson } from "./util";

export const COVER_SIZES: { name: string; format: Format; w: number; h: number }[] = [
  { name: "reel_cover_9x16", format: "9:16", w: 1080, h: 1920 },
  { name: "feed_4x5", format: "4:5", w: 1080, h: 1350 },
  { name: "square_1x1", format: "1:1", w: 1080, h: 1080 },
  { name: "thumb_16x9", format: "16:9", w: 1920, h: 1080 },
];

/** The hero beat: the first beat (the hook) unless a beat is tagged "hero" in its notes. */
export const heroBeat = (plan: BeatPlan) => plan.beats.find((b) => b.notes.includes("hero")) ?? plan.beats[0];

export async function buildCovers(root: string, dir: string, sizes = COVER_SIZES, renderer?: Renderer): Promise<{ name: string; file: string; w: number; h: number }[]> {
  const job = Job.parse(readJson(path.join(dir, "job.request.json")));
  const plan = BeatPlan.parse(readJson(path.join(dir, fs.existsSync(path.join(dir, "plan.override.json")) ? "plan.override.json" : "plan.json")));
  const pack = loadPack(job.style_pack, root);
  const ref = SafeZones.parse(job.safe_zones ?? safeZonesFixture);
  const hero = heroBeat(plan);
  // the hook beat alone, starting at 0, with every word of its headline already spoken by the cover frame
  const words = job.word_times.filter((w) => w.s >= hero.from - 1e-6 && w.s < hero.to - 1e-6).map((w) => ({ ...w, s: w.s - hero.from, e: w.e - hero.from }));
  const len = hero.to - hero.from;
  const r = renderer ?? new RemotionRenderer({ entryPoint: path.join(root, "src/remotion/index.ts"), publicDir: path.join(root, "public") });
  const out: { name: string; file: string; w: number; h: number }[] = [];
  const coverDir = path.join(dir, "covers");
  fs.mkdirSync(coverDir, { recursive: true });
  try {
    for (const s of sizes) {
      const canvas = { ...canvasFor(s.format, job.canvas.fps), w: s.w, h: s.h };
      const p = BeatPlan.parse({ ...plan, canvas, beats: [{ ...hero, from: 0, to: +len.toFixed(3), transition_in: "cut", camera: undefined }] });
      const zones = zonesFor(ref, { w: 1080, h: 1920 }, canvas, s.format);
      const { duration } = beatFrames({ from: 0, to: len }, canvas.fps);
      const file = path.join(coverDir, `${s.name}.png`);
      await r.renderStill({ compositionId: "MotionReel", inputProps: { plan: p, words, pack, zones, platforms: overlaysFor(s.format, job.platforms) }, frame: duration - 1, outFile: file });
      out.push({ name: s.name, file: path.relative(dir, file), w: s.w, h: s.h });
    }
  } finally {
    if (!renderer) await r.close();
  }
  writeJson(path.join(coverDir, "covers.json"), out);
  return out;
}
