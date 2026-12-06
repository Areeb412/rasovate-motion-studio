// B5 evidence generator: renders 2 native stills (early/mid motion + peak/settle) for all B5 3D, Character Story,
// and Presenter scenes into out/b5_stills/ for side-by-side comparison against sheets 1, 7, 8, 9.
import fs from "node:fs";
import path from "node:path";
import { SafeZones, type BeatPlan, type WordTime } from "../contracts/engine_v1/schema";
import safeZonesFixture from "../contracts/engine_v1/fixtures/safe_zones_1080x1920.json";
import { loadPack } from "../src/packs/load";
import { RemotionRenderer } from "../src/render/remotion";

type B5Case = {
  id: string;
  packId: string;
  headline: string;
  part: string;
  props: Record<string, unknown>;
  frameA?: number;
  frameB?: number;
};

const mkWords = (text: string): WordTime[] => {
  const ws = text.split(/\s+/).filter(Boolean);
  return ws.map((w, i) => ({ w, s: +(0.08 + i * 0.22).toFixed(2), e: +(0.08 + (i + 0.85) * 0.22).toFixed(2) }));
};

const CASES: B5Case[] = [
  { id: "globe-arcs", packId: "studio-3d", headline: "WHERE YOUR COFFEE TRAVELS", part: "scene-3d", props: { preset: "globe-arcs", metric: "9,000 km", labels: ["Farm", "Roastery", "You"], at: 0.1 } },
  { id: "exploded-view", packId: "studio-3d", headline: "WHAT IS INSIDE A PHONE", part: "scene-3d", props: { preset: "exploded-view", metric: "5 LAYERS", labels: ["Glass", "Display", "Circuit Board", "Battery", "Frame"], at: 0.1 } },
  { id: "data-city", packId: "studio-3d", headline: "HOURS ONLINE PER DAY", part: "scene-3d", props: { preset: "data-city", metric: "3.5x GROWTH", values: [1.2, 1.9, 2.4, 2.8, 3.6, 4.2, 5.0], at: 0.1 } },
  { id: "size-lineup", packId: "studio-3d", headline: "HOW BIG IS A BLUE WHALE", part: "scene-3d", props: { preset: "size-lineup", metric: "24-30 m", labels: ["Human 1.7m", "Car 4.5m", "Whale 30m"], at: 0.1 } },
  { id: "iso-cutaway", packId: "studio-3d", headline: "A DAY INSIDE A BAKERY", part: "scene-3d", props: { preset: "iso-cutaway", metric: "3 FLOORS", labels: ["Prep 7 AM", "Bake 10 AM", "Sell 4 PM"], at: 0.1 } },
  { id: "product-turntable", packId: "studio-3d", headline: "DAILY BOTANICAL SKIN WASH", part: "scene-3d", props: { preset: "product-turntable", metric: "200 ML", labels: ["Matte Pump", "AHA Complex"], at: 0.1 } },
  { id: "clay-diorama", packId: "studio-3d", headline: "VOLCANO ERUPTION IN 3D", part: "scene-3d", props: { preset: "clay-diorama", metric: "1,200 m", labels: ["Ash Plume", "Magma Vent"], at: 0.1 } },
  { id: "low-poly-atlas", packId: "studio-3d", headline: "WHY ROME BUILT ROADS", part: "scene-3d", props: { preset: "low-poly-atlas", metric: "80,000 km", subtitle: "OVER 1,000 YEARS OF ROMAN ROADS", labels: ["Rome"], at: 0.1 } },
  { id: "physics-toybox", packId: "studio-3d", headline: "WHAT IF YOU TIP THE CHAIN", part: "scene-3d", props: { preset: "physics-toybox", metric: "CANNON 3D", labels: ["Ramp Impulse", "Domino Chain"], at: 0.1 }, frameA: 44, frameB: 78 },
  { id: "veos-diorama", packId: "studio-3d", headline: "INSIDE THE STUDIO PIPELINE", part: "scene-3d", props: { preset: "veos-diorama", metric: "ISO 3D", labels: ["01 Script", "02 Render", "03 Publish"], at: 0.1 } },
  { id: "shadow-puppets", packId: "shadow-puppets", headline: "The Fox and the Crow", part: "shadow-puppets", props: { caption: "The fox praised the crow to win the prize.", at: 0.1 }, frameA: 36, frameB: 120 },
  { id: "visual-novel", packId: "visual-novel", headline: "Welcome to the Studio", part: "visual-novel", props: { speaker: "Mika", line: "They loved it! Every beat matched the brand.", at: 0.1 }, frameA: 36, frameB: 108 },
  { id: "rubber-hose", packId: "rubber-hose", headline: "MONDAY MORNING RUSH", part: "rubber-hose", props: { caption: "Bounce straight into the workflow!", at: 0.1 }, frameA: 59, frameB: 93 },
  { id: "flat-cartoon", packId: "flat-cartoon", headline: "Why systems beat effort", part: "flat-cartoon", props: { speech: "One repeatable pipeline turns 1 idea into 5 posts.", at: 0.1 } },
  { id: "presenter-host", packId: "flat-cartoon", headline: "Meet your studio host", part: "presenter-stage", props: { presenterId: "host-aria", label: "ARIA · HOST", line: "Lip-sync runs locally from your exact word times.", at: 0.1 }, frameA: 42, frameB: 78 },
  { id: "presenter-mascot", packId: "studio-3d", headline: "MEET YOUR BRAND MASCOT", part: "presenter-stage", props: { presenterId: "mascot-bot", label: "RASO BOT · MASCOT", line: "Consistent character identity across every scene.", at: 0.1 }, frameA: 42, frameB: 78 },
];

const outDir = path.resolve("out/b5_stills");
fs.mkdirSync(outDir, { recursive: true });

async function main() {
  const only = process.argv.slice(2).filter((a) => !a.startsWith("-"));
  const targets = only.length ? CASES.filter((c) => only.includes(c.id)) : CASES;
  const zones = SafeZones.parse(safeZonesFixture);
  const r = new RemotionRenderer();
  try {
    for (const c of targets) {
      const pack = loadPack(c.packId);
      const words = mkWords(c.headline);
      const plan: BeatPlan = {
        contract: "engine_v1",
        job_id: `b5_${c.id}`,
        style_pack: pack.id,
        pack_version: pack.version,
        canvas: { w: 1080, h: 1920, fps: 30 },
        beats: [
          {
            id: 1,
            from: 0,
            to: 5,
            words: c.headline,
            layout: "shorts-top",
            headline: { text: c.headline },
            parts: [{ part: c.part, props: c.props }],
            transition_in: "cut",
            sfx: [],
            images: [],
            notes: ["last-beat"],
          },
        ],
      };
      const fA = c.frameA ?? 44;
      const fB = c.frameB ?? 125;
      for (const [tag, frame] of [
        ["a", fA],
        ["b", fB],
      ] as const) {
        const outFile = path.join(outDir, `${c.id}_${tag}.png`);
        const res = await r.renderStill({
          compositionId: "MotionReel",
          inputProps: { plan, words, pack, zones, platforms: ["instagram"] },
          frame,
          outFile,
        });
        console.log(`${c.id}_${tag}: ${res.ms} ms (frame ${frame})`);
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
