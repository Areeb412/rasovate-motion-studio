import { describe, expect, it } from "vitest";
import { makeGrounding, textSlots } from "../../src/plan/grounding";
import { contentArea } from "../../src/plan/zones";
import zones from "../../contracts/engine_v1/fixtures/safe_zones_1080x1920.json";
import { SafeZones } from "../../contracts/engine_v1/schema";

describe("grounding", () => {
  const g = makeGrounding({ script: "Research finds three ideas. That is 5 posts a day.", brandTerms: ["Rasovate"], args: ["Step"] });
  it("accepts words and numbers from the sources", () => {
    expect(g.check("three ideas")).toEqual([]);
    expect(g.check("5 posts")).toEqual([]);
    expect(g.check("Rasovate Step")).toEqual([]);
  });
  it("rejects invented words and numbers", () => {
    expect(g.check("ten ideas").map((i) => i.reason)).toEqual(["number-not-in-script"]);
    expect(g.check("73% growth").map((i) => i.token)).toEqual(["73", "growth"]);
  });
  it("collects text slots but skips identifiers", () => {
    expect(textSlots({ items: [{ icon: "calendar", label: "posts" }], title: "a day" })).toEqual(["posts", "a day"]);
  });
});

describe("content area", () => {
  const z = SafeZones.parse(zones);
  it("excludes caption band and all platform zones", () => {
    const a = contentArea({ w: 1080, h: 1920, fps: 30 }, z, ["instagram", "tiktok", "youtube_shorts"]);
    expect(a.y).toBeGreaterThanOrEqual(220);
    expect(a.y + a.h).toBeLessThanOrEqual(1340);
    expect(a.x + a.w).toBeLessThanOrEqual(920);
    expect(a.x).toBe(64);
  });
  it("is larger with fewer platforms", () => {
    const one = contentArea({ w: 1080, h: 1920, fps: 30 }, z, ["instagram"]);
    const all = contentArea({ w: 1080, h: 1920, fps: 30 }, z, ["instagram", "tiktok"]);
    expect(one.w).toBeGreaterThanOrEqual(all.w);
  });
});
