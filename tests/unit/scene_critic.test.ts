import { describe, expect, it } from "vitest";
import jobJson from "../../contracts/engine_v1/fixtures/job_30s.json";
import packJson from "../../packs/core-flat/pack.json";
import { Job } from "../../contracts/engine_v1/schema";
import { Pack } from "../../src/packs/types";
import { planScenes } from "../../src/plan/scene";
import { critique } from "../../src/plan/critic";

const job = Job.parse(jobJson);
const pack = Pack.parse(packJson);
const registry = new Set(pack.parts);

describe("scene planner + critic", () => {
  const plan = planScenes(job, pack);

  it("produces a plan the critic accepts", () => {
    const c = critique(plan, job, pack, registry);
    expect(c.errors).toEqual([]);
    expect(c.ok).toBe(true);
  });

  it("uses grounded parts: stat for numbers, steps for ordinals, checklist for lists", () => {
    const parts = plan.beats.flatMap((b) => b.parts.map((p) => p.part));
    expect(parts).toContain("stat");
    expect(parts).toContain("steps");
    expect(parts).toContain("checklist");
    const stat = plan.beats.flatMap((b) => b.parts).find((p) => p.part === "stat")!;
    expect(["three", "five"]).toContain(String(stat.props.value).toLowerCase());
  });

  it("starts with a cut and a hook layout, and never crossfades", () => {
    expect(plan.beats[0].transition_in).toBe("cut");
    expect(plan.beats[0].layout).toBe("hook-center");
    expect(plan.beats.every((b) => !/fade|dissolve/.test(b.transition_in))).toBe(true);
  });

  it("is deterministic", () => {
    expect(planScenes(job, pack)).toEqual(plan);
  });

  it("blocks invented text and numbers", () => {
    const bad = structuredClone(plan);
    bad.beats[1].parts = [{ part: "stat", props: { value: "73%", label: "growth" } }];
    const c = critique(bad, job, pack, registry);
    expect(c.ok).toBe(false);
    expect(c.errors.join("\n")).toMatch(/number-not-in-script "73"/);
    expect(c.errors.join("\n")).toMatch(/"growth"/);
  });

  it("blocks unknown parts, crossfades, gaps and too many 3D beats", () => {
    const bad = structuredClone(plan);
    bad.beats[1].parts = [{ part: "does-not-exist", props: {} }];
    bad.beats[2].transition_in = "crossfade";
    bad.beats[3].from += 0.2;
    for (const b of bad.beats.slice(4, 7)) b.parts = [{ part: "glossy-3d", props: {} }];
    const errs = critique(bad, job, pack, new Set([...registry, "glossy-3d"])).errors.join("\n");
    expect(errs).toMatch(/does-not-exist/);
    expect(errs).toMatch(/crossfade/);
    expect(errs).toMatch(/gap\/overlap/);
    expect(errs).toMatch(/3 3D beats/);
  });
});

describe("icons", () => {
  it("every icon the planner can choose exists in lucide-react", async () => {
    const { icons } = await import("lucide-react");
    const { ICONS } = await import("../../src/plan/scene");
    expect([...new Set(Object.values(ICONS))].filter((n) => !(n in icons))).toEqual([]);
  });
  it("stat labels stop at the clause boundary", () => {
    const labels = planScenes(job, pack).beats.flatMap((b) => b.parts).filter((p) => p.part === "stat").map((p) => p.props.label);
    expect(labels).toEqual(expect.arrayContaining(["ideas", "posts a day"]));
  });
});
