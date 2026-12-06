import { describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import jobJson from "../../contracts/engine_v1/fixtures/job_30s.json";
import zonesJson from "../../contracts/engine_v1/fixtures/safe_zones_1080x1920.json";
import packJson from "../../packs/core-flat/pack.json";
import { Job, SafeZones } from "../../contracts/engine_v1/schema";
import { Pack } from "../../src/packs/types";
import { planScenes } from "../../src/plan/scene";
import { critique } from "../../src/plan/critic";
import { applyNote } from "../../src/plan/notes";
import { reviseBeat, undo, readHistory } from "../../src/jobs/revise";
import { zonesFor, canvasFor, formatOf, overlaysFor } from "../../src/plan/formats";
import { contentArea } from "../../src/plan/zones";
import { compileVariant, variantId, Sliders } from "../../src/packs/builder";
import { saveRule, readRules, applyBrain } from "../../src/plan/brain";
import { resolveLook } from "../../src/plan/look";
import { resolvePlanMedia } from "../../src/assets/media";
import { textSlots } from "../../src/plan/grounding";
import { regions } from "../../src/remotion/reel/layout";
import { buildCovers, COVER_SIZES } from "../../src/jobs/covers";
import type { Renderer } from "../../src/render/renderer";
import { writeJson } from "../../src/jobs/util";

const job = Job.parse(jobJson);
const pack = Pack.parse(packJson);
const plan = planScenes(job, pack);
const registry = new Set([...pack.parts, "media"]);

describe("scene notes", () => {
  it("applies common notes deterministically and keeps the plan valid", () => {
    const b = plan.beats[3];
    const bigger = applyNote(plan, b.id, "make it bigger", job, pack);
    expect(bigger.beat.style?.headlineScale).toBeCloseTo(1.18, 2);
    expect(bigger.needsCodex).toBe(false);
    const swapped = applyNote(plan, plan.beats[8].id, "swap the cards for a checklist", job, pack);
    expect(swapped.applied).toContain("part -> checklist");
    const cut = applyNote(plan, plan.beats[2].id, "no transition, just cut", job, pack);
    expect(cut.beat.transition_in).toBe("cut");
    const next = { ...plan, beats: plan.beats.map((x) => (x.id === swapped.beat.id ? swapped.beat : x)) };
    expect(critique(next, job, pack, registry).errors).toEqual([]);
  });
  it("flags notes it cannot apply for the Codex director", () => {
    expect(applyNote(plan, 1, "feels a bit corporate, warmer please", job, pack).needsCodex).toBe(true);
  });
  it("keeps history and one undo restores the previous plan", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ms-rev-"));
    writeJson(path.join(dir, "job.request.json"), job);
    writeJson(path.join(dir, "plan.json"), plan);
    const r1 = reviseBeat(process.cwd(), dir, 2, "make it bigger");
    expect(r1.version).toBe(1);
    const r2 = reviseBeat(process.cwd(), dir, 2, "make it bigger");
    expect(r2.version).toBe(2);
    const u = undo(dir);
    expect(u.restored).toBe(1);
    const current = JSON.parse(fs.readFileSync(path.join(dir, "plan.override.json"), "utf8"));
    expect(current.beats[1].style.headlineScale).toBeCloseTo(1.18, 2);
    expect(readHistory(dir).map((h) => h.v)).toEqual([0, 1, 2, 3]);
  });
});

describe("formats", () => {
  const ref = SafeZones.parse(zonesJson);
  it.each(["9:16", "4:5", "1:1", "16:9"] as const)("%s has a usable content area clear of the caption band", (f) => {
    const c = canvasFor(f);
    const z = zonesFor(ref, { w: 1080, h: 1920 }, c, f);
    const a = contentArea(c, z, overlaysFor(f, job.platforms));
    expect(a.w).toBeGreaterThan(c.w * 0.6);
    expect(a.h).toBeGreaterThan(c.h * 0.35);
    expect(a.y + a.h).toBeLessThanOrEqual(z.caption_band.y0);
    expect(formatOf(c)).toBe(f);
  });
});

describe("style builder", () => {
  it("is bounded, validated and deterministic", () => {
    const v = compileVariant(pack, { motion: 1, corners: 0, hue: 40, texture: "paper" });
    expect(Pack.safeParse(v).success).toBe(true);
    expect(v.tokens.radius).toBe(4);
    expect(v.motion.transitionFrames).toBe(5);
    expect(v.tokens.texture).toBe("paper");
    expect(v.tokens.colors.accent).not.toBe(pack.tokens.colors.accent);
    expect(compileVariant(pack, { motion: 1, corners: 0, hue: 40, texture: "paper" })).toEqual(v);
    expect(() => Sliders.parse({ motion: 3 })).toThrow();
    expect(variantId(pack, Sliders.parse({}))).toMatch(/^core-flat-v[0-9a-f]{6}$/);
  });
  it("moves towards a reference Style DNA by closeness", () => {
    const dna = { palette: ["#101010", "#FAFAFA", "#00C2FF"], type_class: "mono" as const, pacing: "fast" as const };
    const near = compileVariant(pack, { closeness: 1 }, dna);
    expect(near.tokens.colors.accent).toBe("#00C2FF");
    expect(near.tokens.fonts.display).toBe("JetBrains Mono");
    const far = compileVariant(pack, { closeness: 0 }, dna);
    expect(far.tokens.colors.accent).toBe(pack.tokens.colors.accent);
  });
});

describe("client brain", () => {
  it("saves liked choices (latest wins) and applies them per job", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "ms-brain-"));
    saveRule(root, "acme", { kind: "accent", hex: "#00AA77" });
    saveRule(root, "acme", { kind: "avoid_transition", transition: "push-left" });
    saveRule(root, "acme", { kind: "accent", hex: "#112233" });
    const rules = readRules(root, "acme");
    expect(rules.filter((r) => r.kind === "accent")).toHaveLength(1);
    const { pack: p } = applyBrain(pack, job, rules);
    expect(p.tokens.colors.accent).toBe("#112233");
    expect(p.motion.transitions).not.toContain("push-left");
    expect(fs.readFileSync(path.join(root, "clients/acme/style_rules.md"), "utf8")).toMatch(/Never use the "push-left" transition/);
  });
});

describe("look wizard", () => {
  it("snapshots the look and resolves canvas + pack variant deterministically", () => {
    const j = Job.parse({ ...jobJson, look: { format: "4:5", motion: { energy: 0.9, detail: 0.5 }, background: { texture: "grain", lightness: 0 } } });
    const a = resolveLook(j, pack);
    expect(a.canvas).toMatchObject({ w: 1080, h: 1350 });
    expect(a.pack.id).toMatch(/^core-flat-v/);
    expect(resolveLook(j, pack)).toEqual(a);
    expect(resolveLook(job, pack).pack.id).toBe("core-flat");
  });
});

describe("named media per scene & landscape/square layout & covers", () => {
  it("resolves named client media into public/media and keeps media identifiers out of grounding textSlots", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "ms-media-"));
    const mediaDir = path.join(root, "clients", job.client_id, "media");
    fs.mkdirSync(mediaDir, { recursive: true });
    fs.writeFileSync(path.join(mediaDir, "hero_shot.png"), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const withMedia = { ...plan, beats: [{ ...plan.beats[0], parts: [{ part: "media", props: { name: "hero_shot", frame: "card" } }] }, ...plan.beats.slice(1)] };
    expect(textSlots(withMedia.beats[0].parts[0].props)).toEqual([]);
    const resolved = resolvePlanMedia(root, withMedia, job);
    expect(resolved.used).toHaveLength(1);
    expect(resolved.used[0].kind).toBe("image");
    expect(resolved.plan.beats[0].parts[0].props.src).toMatch(/^media\/[0-9a-f]+\.png$/);
    expect(fs.existsSync(path.join(root, "public", String(resolved.plan.beats[0].parts[0].props.src)))).toBe(true);
    const missing = { ...plan, beats: [{ ...plan.beats[0], parts: [{ part: "media", props: { name: "nope" } }] }] };
    expect(() => resolvePlanMedia(root, missing, job)).toThrow(/not found/);
  });

  it("lays out 16:9 landscape side-by-side and 1:1/4:5 top-40%", () => {
    const land = regions("headline-top", { x: 64, y: 64, w: 1792, h: 780 }, "One script becomes a reel", pack.tokens);
    expect(land.visual.x).toBeGreaterThan(land.headline.x + land.headline.w);
    const sq = regions("headline-top", { x: 64, y: 64, w: 952, h: 800 }, "One script becomes a reel", pack.tokens);
    expect(sq.visual.y).toBeGreaterThan(sq.headline.y + sq.headline.h);
    expect(sq.headline.h).toBeLessThanOrEqual(800 * 0.4 + 2);
  });

  it("renders native hero covers at every platform size", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ms-cov-"));
    writeJson(path.join(dir, "job.request.json"), job);
    writeJson(path.join(dir, "plan.json"), plan);
    const calls: { w: number; h: number; file: string }[] = [];
    const stub: Renderer = {
      name: "stub",
      prepare: async () => undefined,
      renderVideo: async () => ({ frames: 0, outFile: "", ms: 0 }),
      renderStill: async (req) => {
        const p = (req.inputProps as { plan: { canvas: { w: number; h: number } } }).plan;
        fs.writeFileSync(req.outFile, "png");
        calls.push({ w: p.canvas.w, h: p.canvas.h, file: req.outFile });
        return { outFile: req.outFile, ms: 1 };
      },
      close: async () => undefined,
    };
    const out = await buildCovers(process.cwd(), dir, COVER_SIZES, stub);
    expect(out.map((c) => `${c.w}x${c.h}`)).toEqual(["1080x1920", "1080x1350", "1080x1080", "1920x1080"]);
    expect(calls).toHaveLength(4);
    expect(fs.existsSync(path.join(dir, "covers/covers.json"))).toBe(true);
  });
});
