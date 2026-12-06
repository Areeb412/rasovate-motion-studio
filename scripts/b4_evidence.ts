// B4 evidence generator: renders 2 native stills per Shorts format (early/build frame + peak/reveal frame)
// using compileShortsJob + MotionReel into out/b4_stills/ so scripts/dev/make_b4_side_by_side.py can assemble
// evidence_2026-12-06/ms_shorts_<format>.png.
import fs from "node:fs";
import path from "node:path";
import { SafeZones } from "../contracts/engine_v1/schema";
import safeZonesFixture from "../contracts/engine_v1/fixtures/safe_zones_1080x1920.json";
import shortsFixtures from "../tests/fixtures/shorts_specs.json";
import { SHORTS_PACK_MAP, compileShortsJob, type ShortsFormat } from "../src/formats/shorts";
import { loadPack } from "../src/packs/load";
import { RemotionRenderer } from "../src/render/remotion";
import { beatFrames } from "../src/remotion/reel/frames";

const ALL_FORMATS = Object.keys(SHORTS_PACK_MAP) as ShortsFormat[];
const outDir = path.resolve("out/b4_stills");
fs.mkdirSync(outDir, { recursive: true });

async function main() {
  const only = process.argv.slice(2).filter((a) => !a.startsWith("-"));
  const targets = only.length ? ALL_FORMATS.filter((f) => only.includes(f)) : ALL_FORMATS;
  const r = new RemotionRenderer();
  const zones = SafeZones.parse(safeZonesFixture);
  try {
    for (const fmt of targets) {
      const compiled = compileShortsJob((shortsFixtures as Record<string, unknown>)[fmt]);
      const pack = loadPack(compiled.packId);
      const fps = compiled.job.canvas.fps;
      const b0 = compiled.plan.beats[0];
      const bLast = compiled.plan.beats[compiled.plan.beats.length - 1];
      const bf0 = beatFrames(b0, fps);
      const bfLast = beatFrames(bLast, fps);

      // Frame A: early/mid build-up (or beat 1 peak for multi-beat formats); Frame B: final reveal
      const frameA =
        compiled.plan.beats.length > 1
          ? bf0.start + Math.max(1, bf0.duration - 2)
          : bf0.start + Math.max(1, Math.round(bf0.duration * 0.34));
      const frameB = bfLast.start + Math.max(1, bfLast.duration - 2);

      for (const [tag, frame] of [
        ["a", frameA],
        ["b", frameB],
      ] as const) {
        const outFile = path.join(outDir, `${fmt}_${tag}.png`);
        const res = await r.renderStill({
          compositionId: "MotionReel",
          inputProps: { plan: compiled.plan, words: compiled.job.word_times, pack, zones, platforms: compiled.job.platforms },
          frame,
          outFile,
        });
        console.log(`${fmt}_${tag}: ${res.ms} ms (frame ${frame}, pack ${pack.id})`);
      }
    }
  } finally {
    await r.close();
  }
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
