// Seeded defects: each planted defect must be caught by analyzeProbes.
import { describe, expect, it } from "vitest";
import { Job, type BeatPlan } from "../../contracts/engine_v1/schema";
import { Pack } from "../../src/packs/types";
import packJson from "../../packs/core-flat/pack.json";
import { analyzeProbes, contrast } from "../../src/qa/analyze";
import type { ProbeFrame, ProbeText } from "../../src/remotion/reel/frames";

const fps = 30;
const job = Job.parse({
  job_id: "qa_unit", client_id: "fixture", duration_s: 2, style_pack: "core-flat",
  script: "Three ideas worked.", word_times: [{ w: "Three", s: 0.2, e: 0.5 }, { w: "ideas", s: 0.6, e: 0.9 }, { w: "worked.", s: 1.0, e: 1.4 }],
});
const pack = Pack.parse(packJson);
const plan: BeatPlan = { contract: "engine_v1", job_id: "qa_unit", style_pack: "core-flat", pack_version: "0", canvas: { w: 1080, h: 1920, fps: 30 }, beats: [{ id: 1, from: 0, to: 2, words: "Three ideas worked.", layout: "hero-top", parts: [], transition_in: "cut", sfx: [], images: [], notes: [] }] };
const area = { x: 64, y: 220, w: 856, h: 1120 };

const word = (w: string, startF: number, x: number, over: Partial<ProbeText> = {}): ProbeText => ({ slot: "headline-word", text: w, x, y: 300, w: 200, h: 90, fontPx: 88, color: "rgb(28, 33, 64)", bg: "rgb(247, 244, 238)", opacity: 1, wordStart: startF, ...over });

function frames(mod?: (f: number, texts: ProbeText[]) => ProbeText[]): ProbeFrame[] {
  return Array.from({ length: 60 }, (_, f) => {
    const texts = [word("Three", 6, 80, { opacity: f >= 6 ? 1 : 0 }), word("ideas", 18, 300, { opacity: f >= 18 ? 1 : 0 }), word("worked.", 30, 520, { opacity: f >= 30 ? 1 : 0 })];
    return { beat: 1, f, texts: mod ? mod(f, texts) : texts };
  });
}
const run = (probes: ProbeFrame[]) => analyzeProbes({ job, plan, pack, area, fps, probes, canvas: { w: 1080, h: 1920 } });
const failed = (probes: ProbeFrame[]) => run(probes).filter((c) => !c.pass).map((c) => c.name);

describe("QA analysis (seeded defects)", () => {
  it("passes a clean beat", () => {
    expect(failed(frames())).toEqual([]);
  });
  it("catches a word shown 4 frames late", () => {
    expect(failed(frames((f, t) => { t[1].opacity = f >= 22 ? 1 : 0; return t; }))).toContain("word-timing");
  });
  it("catches a spoken word that never appears", () => {
    expect(failed(frames((f, t) => t.slice(0, 2)))).toContain("word-timing");
  });
  it("catches text in the caption band", () => {
    expect(failed(frames((f, t) => { t[2].y = 1400; return t; }))).toContain("text-inside-safe-area");
  });
  it("catches text cut at the frame edge", () => {
    expect(failed(frames((f, t) => { t[2].x = 1000; return t; }))).toContain("text-inside-frame");
  });
  it("catches overlapping text from two layers", () => {
    expect(failed(frames((f, t) => [...t, { ...t[0], slot: "stat-label", text: "ideas", x: 90 }]))).toContain("text-overlap");
  });
  it("catches an invented word or number", () => {
    const f1 = failed(frames((f, t) => [...t, { ...t[0], slot: "stat-label", text: "73% growth", x: 300, y: 800 }]));
    expect(f1).toContain("grounded-words");
  });
  it("catches low contrast and tiny text", () => {
    expect(failed(frames((f, t) => { t[0].color = "rgb(235, 232, 226)"; return t; }))).toContain("contrast");
    expect(failed(frames((f, t) => { t[0].fontPx = 18; return t; }))).toContain("min-text-size");
  });
  it("catches missing probe frames (render skipped frames)", () => {
    expect(failed(frames().slice(0, 30))).toContain("probe-coverage");
  });
  it("judges placement only after an in-beat transition, so a defect that stays is still caught", () => {
    const pushPlan = { ...plan, beats: [{ ...plan.beats[0], transition_in: "push-left" }] };
    const run2 = (probes: ProbeFrame[]) => analyzeProbes({ job, plan: pushPlan, pack, area, fps, probes, canvas: { w: 1080, h: 1920 } }).filter((c) => !c.pass).map((c) => c.name);
    expect(run2(frames((f, t) => { if (f < pack.motion.transitionFrames) t[0].x = 1000; return t; }))).toEqual([]);
    expect(run2(frames((f, t) => { t[0].y = 1400; return t; }))).toContain("text-inside-safe-area");
  });
  it("computes WCAG contrast", () => {
    expect(contrast("rgb(0,0,0)", "rgb(255,255,255)")).toBeCloseTo(21, 0);
    expect(contrast("#777777", "#ffffff")!).toBeCloseTo(4.48, 1);
  });
});
