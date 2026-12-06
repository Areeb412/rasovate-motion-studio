// B5 (S8) full-pipeline 2-core DOM QA + media QA + 3D cost verification:
// Runs a real 4-beat reel through runJob (2 real 3D beats capped <= 2/reel + 1 character beat + 1 presenter beat)
// plus a standalone visual-novel character beat, verifying 100% DOM QA + media QA + 2-core KVM 2 render cost.
import fs from "node:fs";
import path from "node:path";
import safeZonesFixture from "../contracts/engine_v1/fixtures/safe_zones_1080x1920.json";
import { Job, SafeZones, type BeatPlan, type WordTime } from "../contracts/engine_v1/schema";
import { loadPack } from "../src/packs/load";
import { runJob } from "../src/jobs/runner";
import { readJson, writeJson } from "../src/jobs/util";

const OUT = path.resolve("out/quick_b5");
fs.mkdirSync(OUT, { recursive: true });

const mkWords = (from: number, text: string): WordTime[] => {
  const ws = text.split(/\s+/).filter(Boolean);
  return ws.map((w, i) => ({ w, s: +(from + 0.08 + i * 0.2).toFixed(2), e: +(from + 0.08 + (i + 0.85) * 0.2).toFixed(2) }));
};

function makeJob(jobId: string, packId: string, durationSec: number, text: string, words: WordTime[]): Job {
  const zones = SafeZones.parse(safeZonesFixture);
  return Job.parse({
    contract: "engine_v1",
    job_id: jobId,
    client_id: "quick_b5",
    canvas: { w: 1080, h: 1920, fps: 30 },
    duration_s: durationSec,
    style_pack: packId,
    brand_kit: {
      brand_name: "Rasovate",
      primary_font: "Space Grotesk",
      secondary_font: "Inter",
      accent_color_hex: "#38BDF8",
      background_color_hex: "#090E1C",
      text_color_hex: "#F8FAFC",
      glossary: [],
    },
    script: text,
    word_times: words,
    language: "en",
    mode: "full",
    platforms: ["instagram"],
    safe_zones: zones,
    profile: "final",
    image_gen: false,
    script_approved: true,
  });
}

async function main() {
  const pack3d = loadPack("studio-3d");
  const packVn = loadPack("visual-novel");

  const b1 = "WHAT IS INSIDE A PHONE";
  const b1Script = "What is inside a phone? 5 layers: Glass, Display, Circuit Board, Battery, and Frame.";
  const b2 = "WHAT IF YOU TIP THE CHAIN";
  const b2Script = "What if you tip the chain? Cannon 3D ramp impulse starts the domino chain.";
  const b3 = "MEET YOUR BRAND MASCOT";
  const b3Script = "Meet your brand mascot Raso Bot Mascot: consistent character identity across every scene.";
  const allText = `${b1Script} ${b2Script} ${b3Script}`;
  const words3d = [...mkWords(0, b1), ...mkWords(3.5, b2), ...mkWords(7.0, b3)];
  const plan3d: BeatPlan = {
    contract: "engine_v1",
    job_id: "quick_b5_3d_reel",
    style_pack: pack3d.id,
    pack_version: pack3d.version,
    canvas: { w: 1080, h: 1920, fps: 30 },
    beats: [
      {
        id: 1,
        from: 0,
        to: 3.5,
        words: b1Script,
        layout: "shorts-top",
        headline: { text: b1 },
        parts: [{ part: "scene-3d", props: { preset: "exploded-view", metric: "5 LAYERS", labels: ["Glass", "Display", "Circuit Board", "Battery", "Frame"], at: 0.1 } }],
        transition_in: "cut",
        sfx: [],
        images: [],
        notes: [],
      },
      {
        id: 2,
        from: 3.5,
        to: 7.0,
        words: b2Script,
        layout: "shorts-top",
        headline: { text: b2 },
        parts: [{ part: "scene-3d", props: { preset: "physics-toybox", metric: "CANNON 3D", labels: ["Ramp Impulse", "Domino Chain"], at: 0.1 } }],
        transition_in: "cut",
        sfx: [],
        images: [],
        notes: [],
      },
      {
        id: 3,
        from: 7.0,
        to: 10.5,
        words: b3Script,
        layout: "shorts-top",
        headline: { text: b3 },
        parts: [{ part: "presenter-stage", props: { presenterId: "mascot-bot", label: "RASO BOT · MASCOT", line: "Consistent character identity across every scene.", at: 0.1 } }],
        transition_in: "cut",
        sfx: [],
        images: [],
        notes: ["last-beat"],
      },
    ],
  };

  const vnHeadline = "Welcome to the Studio";
  const vnScript = "Welcome to the Studio. Mika says: They loved it! Every beat matched the brand.";
  const vnWords = mkWords(0, vnHeadline);
  const planVn: BeatPlan = {
    contract: "engine_v1",
    job_id: "quick_b5_visual_novel",
    style_pack: packVn.id,
    pack_version: packVn.version,
    canvas: { w: 1080, h: 1920, fps: 30 },
    beats: [
      {
        id: 1,
        from: 0,
        to: 5.0,
        words: vnScript,
        layout: "shorts-top",
        headline: { text: vnHeadline },
        parts: [{ part: "visual-novel", props: { speaker: "Mika", line: "They loved it! Every beat matched the brand.", at: 0.1 } }],
        transition_in: "cut",
        sfx: [],
        images: [],
        notes: ["last-beat"],
      },
    ],
  };

  const cases = [
    { key: "b5:studio-3d-2beats+presenter", job: makeJob("quick_b5_3d_reel", pack3d.id, 10.5, allText, words3d), plan: plan3d },
    { key: "b5:visual-novel", job: makeJob("quick_b5_visual_novel", packVn.id, 5.0, vnScript, vnWords), plan: planVn },
  ];

  const results: Record<string, { ok: boolean; s: number; detail?: string }> = {};
  for (const c of cases) {
    const t0 = Date.now();
    try {
      const res = await runJob(c.job, { jobsDir: path.join(OUT, "jobs"), plan: c.plan });
      const qa = readJson<{ checks: { name: string; pass: boolean; beat?: number; detail?: string }[] }>(
        path.join(OUT, "jobs", "quick_b5", c.job.job_id, "qa.json"),
      );
      const bad = qa.checks.filter((x) => !x.pass).map((x) => `${x.name}${x.beat ? `#${x.beat}` : ""}${x.detail ? `(${x.detail})` : ""}`);
      results[c.key] = { ok: res.status === "done" && bad.length === 0, s: +((Date.now() - t0) / 1000).toFixed(2), detail: bad.join("; ") || undefined };
    } catch (e) {
      results[c.key] = { ok: false, s: +((Date.now() - t0) / 1000).toFixed(2), detail: String((e as Error).message).slice(0, 300) };
    }
    console.log(c.key, JSON.stringify(results[c.key]));
  }
  writeJson(path.join(OUT, "last.json"), results);
  const failed = Object.entries(results).filter(([, v]) => !v.ok);
  console.log(JSON.stringify({ total: Object.keys(results).length, failed: failed.map(([k, v]) => `${k}: ${v.detail}`) }, null, 1));
  process.exit(failed.length ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
