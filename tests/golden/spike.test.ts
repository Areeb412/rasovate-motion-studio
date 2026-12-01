// Golden-frame tests for the B1 spike beats: same input -> same frames (rule 7), and no visual regressions (rule 9).
// First run (or UPDATE_GOLDEN=1) writes tests/golden/frames/*.png; later runs compare with pixelmatch.
import fs from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PNG } from "pngjs";
import pixelmatch from "pixelmatch";
import { RemotionRenderer } from "../../src/render/remotion";

const OUT = path.resolve("out/test-golden");
const GOLD = path.resolve("tests/golden/frames");
const CASES: [string, number][] = [
  ["SpikeFlat", 20],
  ["SpikeFlat", 140],
  ["SpikeBlueprint", 120],
  ["Spike3D", 120],
];

let r: RemotionRenderer;
beforeAll(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(GOLD, { recursive: true });
  r = new RemotionRenderer({ gl: "swangle" });
  await r.prepare();
});
afterAll(async () => {
  await r?.close();
});

const load = (p: string) => PNG.sync.read(fs.readFileSync(p));

describe("spike golden frames", () => {
  for (const [comp, frame] of CASES) {
    it(`${comp} frame ${frame} is deterministic and matches golden`, async () => {
      const a = path.join(OUT, `${comp}_${frame}_a.png`);
      const b = path.join(OUT, `${comp}_${frame}_b.png`);
      await r.renderStill({ compositionId: comp, frame, outFile: a });
      await r.renderStill({ compositionId: comp, frame, outFile: b });
      const A = load(a), B = load(b);
      expect([A.width, A.height]).toEqual([1080, 1920]);
      // determinism: two renders of the same input are pixel-identical
      expect(pixelmatch(A.data, B.data, null, A.width, A.height, { threshold: 0 })).toBe(0);
      const g = path.join(GOLD, `${comp}_${frame}.png`);
      if (!fs.existsSync(g) || process.env.UPDATE_GOLDEN === "1") {
        fs.copyFileSync(a, g);
        return;
      }
      const G = load(g);
      const diff = pixelmatch(A.data, G.data, null, A.width, A.height, { threshold: 0.05 });
      expect(diff / (A.width * A.height)).toBeLessThan(0.0005);
    });
  }
});
