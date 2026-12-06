// B3 evidence generator: renders 2 native stills per B3 pack (beat 1 hook + signature visual beat) + QA check,
// and writes raw stills to out/b3_stills/ so scripts/dev/make_side_by_side.py can assemble evidence_2026-12-06/ms_<pack>.png
// and the shuffled blind-test page.
import fs from "node:fs";
import path from "node:path";
import { Job, SafeZones } from "../contracts/engine_v1/schema";
import jobFixture from "../contracts/engine_v1/fixtures/job_30s.json";
import hinglishFixture from "../tests/fixtures/job_hinglish_6agents.json";
import safeZonesFixture from "../contracts/engine_v1/fixtures/safe_zones_1080x1920.json";
import { loadPack } from "../src/packs/load";
import { planScenes } from "../src/plan/scene";
import { RemotionRenderer } from "../src/render/remotion";
import { beatFrames } from "../src/remotion/reel/frames";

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

const outDir = path.resolve("out/b3_stills");
fs.mkdirSync(outDir, { recursive: true });

async function main() {
  const only = process.argv.slice(2).filter((a) => !a.startsWith("-"));
  const targetPacks = only.length ? B3_PACKS.filter((p) => only.includes(p)) : [...B3_PACKS];
  const r = new RemotionRenderer();
  const zones = SafeZones.parse(safeZonesFixture);
  try {
    for (const id of targetPacks) {
      const pack = loadPack(id);
      const rawJob = id === "neon-node-graph" ? hinglishFixture : jobFixture;
      const job = Job.parse({ ...rawJob, style_pack: id, script_approved: true, image_gen: false });
      const plan = planScenes(job, pack);
      const fps = job.canvas.fps;
      // Pick beat 1 (hook) and a mid-reel beat showing a signature part (checklist/flow/bar-chart/stat/node-graph)
      const b0 = plan.beats[0];
      const bSig = plan.beats.find((b, i) => i > 0 && b.parts.some((p) => ["compare-split", "node-graph", "flow", "bar-chart", "terminal", "browser", "notification", "checklist", "stat", "badge-stamp"].includes(p.part))) ?? plan.beats[Math.min(2, plan.beats.length - 1)];
      const picks: [string, typeof b0][] = [
        ["a", b0],
        ["b", bSig],
      ];
      for (const [tag, beat] of picks) {
        const bf = beatFrames(beat, fps);
        const frame = bf.start + Math.max(1, bf.duration - 2);
        const outFile = path.join(outDir, `${id}_${tag}.png`);
        const res = await r.renderStill({
          compositionId: "MotionReel",
          inputProps: { plan, words: job.word_times, pack, zones, platforms: job.platforms },
          frame,
          outFile,
        });
        console.log(`${id}_${tag}: ${res.ms} ms (beat ${beat.id}, parts: ${beat.parts.map((p) => p.part).join(",")})`);
      }
    }
  } finally {
    await r.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
