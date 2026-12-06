import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import job from "../../contracts/engine_v1/fixtures/job_30s.json";
import zones from "../../contracts/engine_v1/fixtures/safe_zones_1080x1920.json";
import { Job, SafeZones, BeatPlan, QaReport } from "../../contracts/engine_v1/schema";

describe("engine_v1 contract", () => {
  it("the 30 s job fixture parses with defaults applied", () => {
    const j = Job.parse(job);
    expect(j.canvas).toEqual({ w: 1080, h: 1920, fps: 30 });
    expect(j.word_times.length).toBeGreaterThan(60);
    expect(j.mode).toBe("full");
  });

  it("safe-zone fixture parses and keeps the caption band inside the canvas", () => {
    const z = SafeZones.parse(zones);
    expect(z.caption_band.y1).toBeLessThanOrEqual(1920);
    expect(Object.keys(z.platform)).toEqual(expect.arrayContaining(["instagram", "tiktok", "youtube_shorts"]));
  });

  it("rejects bad input with clear errors", () => {
    const bad = Job.safeParse({ ...job, job_id: "x", word_times: [{ w: "a", s: 2, e: 1 }] });
    expect(bad.success).toBe(false);
    const msgs = bad.error!.issues.map((i) => i.path.join(".") + ": " + i.message).join("\n");
    expect(msgs).toMatch(/job_id/);
    expect(msgs).toMatch(/word end before start/);
  });

  it("cutaway slots must be 3-8 s", () => {
    expect(Job.safeParse({ ...job, mode: "cutaways", cutaway_slots: [{ from: 1, to: 2 }] }).success).toBe(false);
    expect(Job.safeParse({ ...job, mode: "cutaways", cutaway_slots: [{ from: 1, to: 5 }] }).success).toBe(true);
  });

  it("beat plan and qa report schemas accept minimal valid objects", () => {
    expect(BeatPlan.parse({ job_id: "j1", style_pack: "core-flat", canvas: { w: 1080, h: 1920, fps: 30 }, beats: [{ id: 1, from: 0, to: 2, words: "hi", layout: "hero" }] }).beats[0].transition_in).toBe("cut");
    expect(QaReport.parse({ job_id: "j1", pass: true, checks: [] }).contract).toBe("engine_v1");
  });

  it("exported JSON Schemas are up to date", () => {
    execFileSync("npx", ["tsx", "scripts/export_schemas.ts", "--check"], { stdio: "pipe" });
  });
});
