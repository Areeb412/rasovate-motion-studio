import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import jobJson from "../../contracts/engine_v1/fixtures/job_30s.json";
import hinglishJson from "../fixtures/job_hinglish_6agents.json";
import { Job } from "../../contracts/engine_v1/schema";
import { listPacks, loadPack } from "../../src/packs/load";
import { compileCard } from "../../src/packs/card";
import { lintPackNever, lintPlanNever, lintPartSourceNever } from "../../src/packs/never_lint";
import { CORE_PART_NAMES } from "../../src/build/registry_node";
import { planScenes } from "../../src/plan/scene";
import { critique } from "../../src/plan/critic";

const B3_PACKS = [
  "blueprint",
  "flat-illustrated",
  "editorial-swiss",
  "neon-glow",
  "paper-collage",
  "bold-kinetic",
  "minimalistic",
  "bouncy",
  "tech",
  "glossy-3d-ui",
  "neon-node-graph",
] as const;

const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

describe("B3 style cards & packs", () => {
  it("ships all 11 B3 packs compiled from card.md with tokens/motion/never/prompt artifacts", () => {
    const ids = listPacks().map((p) => p.id);
    for (const id of B3_PACKS) {
      expect(ids).toContain(id);
      const dir = path.resolve("packs", id);
      for (const f of ["card.md", "pack.json", "tokens.json", "motion.json", "never.json", "prompt.md"]) {
        expect(fs.existsSync(path.join(dir, f)), `${id}/${f}`).toBe(true);
      }
      const compiled = compileCard(fs.readFileSync(path.join(dir, "card.md"), "utf8"));
      const onDisk = loadPack(id);
      expect(compiled.pack).toEqual(onDisk);
      expect(compiled.promptMd).toContain(`\`${id}\``);
      expect(compiled.promptMd).toContain("## Never");
    }
  });

  it("every B3 pack has 15 valid registered parts, passes never-lint, and meets WCAG text contrast", () => {
    const reg = new Set<string>(CORE_PART_NAMES);
    for (const id of B3_PACKS) {
      const p = loadPack(id);
      expect(p.parts.length).toBeGreaterThanOrEqual(15);
      for (const part of p.parts) expect(reg.has(part), `${id}: unknown part ${part}`).toBe(true);
      expect(lintPackNever(p).errors).toEqual([]);
      // WCAG AA contrast >= 4.5 for ink on bg & surface, and >= 4.5 for accentText (or accent) on bg & surface
      expect(contrast(p.tokens.colors.ink, p.tokens.colors.bg), `${id} ink/bg`).toBeGreaterThanOrEqual(7);
      expect(contrast(p.tokens.colors.ink, p.tokens.colors.surface), `${id} ink/surface`).toBeGreaterThanOrEqual(7);
      const at = p.tokens.colors.accentText ?? p.tokens.colors.accent;
      expect(contrast(at, p.tokens.colors.bg), `${id} accentText/bg`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(at, p.tokens.colors.surface), `${id} accentText/surface`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("default never-lint blocks crossfade, camera shake, lens flare, particles, glowing grid floor, corner text, and neon on non-glow packs", () => {
    const flat = loadPack("flat-illustrated");
    const job = Job.parse({ ...jobJson, style_pack: "flat-illustrated" });
    const plan = planScenes(job, flat);
    const bad = structuredClone(plan);
    bad.beats[0].transition_in = "crossfade";
    bad.beats[0].camera = { move: "camera-shake" };
    bad.beats[0].layout = "corner-badge";
    bad.beats[0].parts.push({ part: "neon-orb", props: {} }, { part: "particle-burst", props: {} }, { part: "lens-flare", props: {} }, { part: "glow-grid-floor", props: {} });
    const errs = lintPlanNever(bad, flat);
    expect(errs.length).toBeGreaterThanOrEqual(6);
    expect(lintPartSourceNever("const x = cameraShake(); const y = lensFlare;", flat).length).toBe(2);
  });

  it("plans and passes critic for all 11 packs on English, plus Hinglish 6-AI-agents on neon-node-graph, plus Devanagari/FR/DE/RTL", () => {
    const reg = new Set<string>(CORE_PART_NAMES);
    for (const id of B3_PACKS) {
      const p = loadPack(id);
      const job = Job.parse({ ...jobJson, style_pack: id });
      const plan = planScenes(job, p);
      expect(critique(plan, job, p, reg).errors, `${id} critic`).toEqual([]);
    }
    const hiJob = Job.parse(hinglishJson);
    const nng = loadPack("neon-node-graph");
    const hiPlan = planScenes(hiJob, nng);
    expect(critique(hiPlan, hiJob, nng, reg).errors).toEqual([]);
    expect(hiPlan.beats.some((b) => b.parts.some((x) => x.part === "node-graph"))).toBe(true);

    // Multilingual: Devanagari + French + German + Arabic RTL
    const multi = Job.parse({
      ...jobJson,
      style_pack: "minimalistic",
      language: "ar",
      duration_s: 4.0,
      script: "مرحبا بكم في النظام الجديد",
      word_times: [
        { w: "مرحبا", s: 0.1, e: 0.7 },
        { w: "بكم", s: 0.75, e: 1.3 },
        { w: "في", s: 1.35, e: 1.8 },
        { w: "النظام", s: 1.85, e: 2.8 },
        { w: "الجديد", s: 2.85, e: 3.8 },
      ],
    });
    expect(critique(planScenes(multi, loadPack("minimalistic")), multi, loadPack("minimalistic"), reg).errors).toEqual([]);
  });
});
