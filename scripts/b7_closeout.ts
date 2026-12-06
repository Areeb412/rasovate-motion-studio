// B7 Coverage & Parity Close-out Verification & Evidence Generator:
// 1) Renders the 5 secondary Three.js 3D presets (#9 Bio Glow, #10 Cosmic Scale, #15 Glass Icons, #19 Deep Layers, #20 Synth Grid)
//    -> evidence_2026-12-06/ms_b7_3d_remaining_5.png
// 2) Renders the 6 Section A remaining styles (#27 Parchment Map, #30 Evidence Board, #31 Storybook, #32 Pixel Quest, #36 Tactics Board, #53 Stack Split)
//    -> evidence_2026-12-06/ms_b7_section_a_6styles.png
// 3) Renders real 1:1 (1080x1080), 4:5 (1080x1350), 16:9 (1920x1080) videos + 3.5s Cutaway MP4 + native Covers at all 4 platform sizes
//    verifying exact pixel dimensions via ffprobe -> evidence_2026-12-06/ms_b7_formats_and_covers.png
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import safeZonesFixture from "../contracts/engine_v1/fixtures/safe_zones_1080x1920.json";
import jobFixture from "../contracts/engine_v1/fixtures/job_30s.json";
import { Job, SafeZones, type BeatPlan, type WordTime } from "../contracts/engine_v1/schema";
import { loadPack } from "../src/packs/load";
import { RemotionRenderer } from "../src/render/remotion";
import { canvasFor, overlaysFor, zonesFor, type Format } from "../src/plan/formats";
import { buildCovers } from "../src/jobs/covers";
import { writeJson } from "../src/jobs/util";

const ROOT = process.cwd();
const OUT = path.resolve("out/b7_closeout");
const EV = "/mnt/d/Rasovate Setup/AI-Content-System/Research_Architecture_2026-11-28/evidence_2026-12-06";
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(EV, { recursive: true });

const mkWords = (text: string): WordTime[] => {
  const ws = text.split(/\s+/).filter(Boolean);
  return ws.map((w, i) => ({ w, s: +(0.08 + i * 0.2).toFixed(2), e: +(0.08 + (i + 0.85) * 0.2).toFixed(2) }));
};

function runTools(args: string[]) {
  const py = path.join(ROOT, ".venv-cutout/bin/python");
  execFileSync(fs.existsSync(py) ? py : "python3", [path.join(ROOT, "scripts/dev/still_pack_tools.py"), ...args], { stdio: "inherit" });
}

function probeVideo(mp4: string): { w: number; h: number; frames: number } {
  const raw = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,nb_frames", "-of", "json", mp4], { encoding: "utf8" });
  const st = JSON.parse(raw).streams[0];
  return { w: Number(st.width), h: Number(st.height), frames: Number(st.nb_frames) };
}

async function main() {
  const zones = SafeZones.parse(safeZonesFixture);
  const r = new RemotionRenderer();
  const report: Record<string, unknown> = {};

  try {
    // 1. 5 remaining Three.js 3D presets (#9, #10, #15, #19, #20)
    const threeCases = [
      { id: "09_bio-glow", headline: "INSIDE THE BLOODSTREAM", props: { preset: "bio-glow", metric: "5M / uL", labels: ["Red Cell", "Immune Cell"], at: 0.1 } },
      { id: "10_cosmic-scale", headline: "EARTH VS THE SUN", props: { preset: "cosmic-scale", metric: "109x WIDE", labels: ["Earth", "Sun"], at: 0.1 } },
      { id: "15_glass-icons", headline: "MODULAR STUDIO BLOCKS", props: { preset: "glass-icons", metric: "3D GLASS", labels: ["Core Tile"], at: 0.1 } },
      { id: "19_deep-layers", headline: "BENEATH THE SURFACE", props: { preset: "deep-layers", metric: "4 STRATA", labels: ["Topsoil", "Bedrock", "Magma"], at: 0.1 } },
      { id: "20_synth-grid", headline: "NEON HORIZON LOOP", props: { preset: "synth-grid", metric: "80s SYNTH", labels: ["Solar Grid"], at: 0.1 } },
    ];
    const pack3d = loadPack("studio-3d", ROOT);
    const threePngs: string[] = [];
    for (const c of threeCases) {
      const plan: BeatPlan = {
        contract: "engine_v1",
        job_id: `b7_${c.id}`,
        style_pack: pack3d.id,
        pack_version: pack3d.version,
        canvas: { w: 1080, h: 1920, fps: 30 },
        beats: [{ id: 1, from: 0, to: 4, words: c.headline, layout: "shorts-top", headline: { text: c.headline }, parts: [{ part: "scene-3d", props: c.props }], transition_in: "cut", sfx: [], images: [], notes: ["last-beat"] }],
      };
      const outPng = path.join(OUT, `${c.id}.png`);
      await r.renderStill({ compositionId: "MotionReel", inputProps: { plan, words: mkWords(c.headline), pack: pack3d, zones, platforms: ["instagram"] }, frame: 84, outFile: outPng });
      threePngs.push(outPng);
      console.log(`rendered ${c.id}`);
    }
    runTools(["--contact", path.join(EV, "ms_b7_3d_remaining_5.png"), "--cols", "5", "--thumb-w", "320", ...threePngs]);

    // 2. 6 Section A styles (#27 Parchment Map, #30 Evidence Board, #31 Storybook, #32 Pixel Quest, #36 Tactics Board, #53 Stack Split)
    const secACases = [
      {
        id: "27_parchment-map",
        packId: "paper-collage",
        headline: "THE SILK ROAD ROUTE",
        part: "section-a-stage",
        props: { theme: "parchment-map", items: ["Xi'an", "Samarkand", "Venice"], subtitle: "6,400 km Overland Trade Corridor", at: 0.1 },
      },
      {
        id: "30_evidence-board",
        packId: "paper-collage",
        headline: "CONNECT THE CLUES",
        part: "section-a-stage",
        props: { theme: "evidence-board", items: ["EXHIBIT A · LEAD", "EXHIBIT B · PROOF", "VERDICT · MATCH"], at: 0.1 },
      },
      {
        id: "31_storybook",
        packId: "flat-illustrated",
        headline: "Once upon a brand system",
        part: "section-a-stage",
        props: { theme: "storybook", subtitle: "Every unforgettable brand tells its story one crisp chapter at a time.", at: 0.1 },
      },
      {
        id: "32_pixel-quest",
        packId: "tech",
        headline: "LEVEL UP YOUR PIPELINE",
        part: "section-a-stage",
        props: { theme: "pixel-quest", metric: "XP +500", items: ["QUEST: SHIP 5 POSTS DAILY", "STATUS: BRAND PACK UNLOCKED"], at: 0.1 },
      },
      {
        id: "36_tactics-board",
        packId: "blueprint",
        headline: "THE 3-MOVE PLAYBOOK",
        part: "section-a-stage",
        props: { theme: "tactics-board", items: ["01 HOOK", "02 PROOF", "03 CTA"], at: 0.1 },
      },
      {
        id: "53_stack-split",
        packId: "bold-kinetic",
        headline: "STACK SPLIT OVERLAY",
        part: "section-a-stage",
        props: { theme: "stack-split", items: ["Speaker clip composited by Engine"], at: 0.1 },
      },
    ];
    const secAPngs: string[] = [];
    for (const c of secACases) {
      const pack = loadPack(c.packId, ROOT);
      const plan: BeatPlan = {
        contract: "engine_v1",
        job_id: `b7_${c.id}`,
        style_pack: pack.id,
        pack_version: pack.version,
        canvas: { w: 1080, h: 1920, fps: 30 },
        beats: [{ id: 1, from: 0, to: 4, words: c.headline, layout: "shorts-top", headline: { text: c.headline }, parts: [{ part: c.part, props: c.props }], transition_in: "cut", sfx: [], images: [], notes: ["last-beat"] }],
      };
      const outPng = path.join(OUT, `${c.id}.png`);
      await r.renderStill({ compositionId: "MotionReel", inputProps: { plan, words: mkWords(c.headline), pack, zones, platforms: ["instagram"] }, frame: 84, outFile: outPng });
      secAPngs.push(outPng);
      console.log(`rendered ${c.id}`);
    }
    runTools(["--contact", path.join(EV, "ms_b7_section_a_6styles.png"), "--cols", "3", "--thumb-w", "340", ...secAPngs]);

    // 3. Real 1:1, 4:5, 16:9 videos + 3.5s Cutaway MP4 + native Covers at all 4 platform sizes
    const packEd = loadPack("editorial-swiss", ROOT);
    const fmtResults: Record<string, unknown> = {};
    const fmtPngs: string[] = [];
    for (const fmt of ["1:1", "4:5", "16:9"] as Format[]) {
      const canvas = canvasFor(fmt, 30);
      const z = zonesFor(zones, { w: 1080, h: 1920 }, canvas, fmt);
      const headline = `Native ${fmt} layout render`;
      const plan: BeatPlan = {
        contract: "engine_v1",
        job_id: `b7_fmt_${fmt.replace(":", "x")}`,
        style_pack: packEd.id,
        pack_version: packEd.version,
        canvas,
        beats: [{ id: 1, from: 0, to: 2.5, words: headline, layout: "hook-center", headline: { text: headline }, parts: [{ part: "stat", props: { value: fmt, label: `${canvas.w}x${canvas.h} native`, at: 0.2 } }], transition_in: "cut", sfx: [], images: [], notes: ["last-beat"] }],
      };
      const mp4 = path.join(OUT, `video_${fmt.replace(":", "x")}.mp4`);
      const png = path.join(OUT, `format_${fmt.replace(":", "x")}.png`);
      const inputProps = { plan, words: mkWords(headline), pack: packEd, zones: z, platforms: overlaysFor(fmt, ["instagram"]) };
      await r.renderVideo({ compositionId: "MotionReel", inputProps, outFile: mp4, profile: "final" });
      await r.renderStill({ compositionId: "MotionReel", inputProps, frame: 55, outFile: png });
      const meta = probeVideo(mp4);
      if (meta.w !== canvas.w || meta.h !== canvas.h) throw new Error(`wrong dims for ${fmt}: ${JSON.stringify(meta)}`);
      fmtResults[fmt] = meta;
      fmtPngs.push(png);
      console.log(`verified ${fmt} MP4: ${meta.w}x${meta.h} (${meta.frames} frames)`);
    }

    // Cutaway beat 3.5 s MP4 (9:16 insert)
    const cutHead = "Cutaway insert beat";
    const cutPlan: BeatPlan = {
      contract: "engine_v1",
      job_id: "b7_cutaway",
      style_pack: packEd.id,
      pack_version: packEd.version,
      canvas: { w: 1080, h: 1920, fps: 30 },
      beats: [{ id: 1, from: 0, to: 3.5, words: cutHead, layout: "shorts-top", headline: { text: cutHead }, parts: [{ part: "stat", props: { value: "3.5s", label: "Footage Cutaway Insert", at: 0.2 } }], transition_in: "slide-up", sfx: [], images: [], notes: ["last-beat"] }],
    };
    const cutMp4 = path.join(OUT, "cutaway_3_5s.mp4");
    await r.renderVideo({ compositionId: "MotionReel", inputProps: { plan: cutPlan, words: mkWords(cutHead), pack: packEd, zones, platforms: ["instagram"] }, outFile: cutMp4, profile: "final" });
    const cutMeta = probeVideo(cutMp4);
    fmtResults.cutaway = cutMeta;
    console.log(`verified cutaway MP4: ${cutMeta.w}x${cutMeta.h} (${cutMeta.frames} frames)`);

    // Native covers at all 4 platform sizes via buildCovers()
    const coverJobDir = path.join(OUT, "cover_job");
    fs.mkdirSync(coverJobDir, { recursive: true });
    const cJob = Job.parse({ ...jobFixture, job_id: "b7_covers", style_pack: "editorial-swiss" });
    writeJson(path.join(coverJobDir, "job.request.json"), cJob);
    writeJson(path.join(coverJobDir, "plan.json"), {
      contract: "engine_v1",
      job_id: "b7_covers",
      style_pack: packEd.id,
      pack_version: packEd.version,
      canvas: { w: 1080, h: 1920, fps: 30 },
      beats: [{ id: 1, from: 0, to: 4.2, words: "Most small brands post every day and still feel stuck.", layout: "hook-center", headline: { text: "Most small brands post every day and still feel stuck." }, parts: [{ part: "stat", props: { value: "5x", label: "Posts per script", at: 0.2 } }], transition_in: "cut", sfx: [], images: [], notes: ["hero"] }],
    });
    const covers = await buildCovers(ROOT, coverJobDir, undefined, r);
    fmtResults.covers = covers;
    const coverPngs = covers.map((c) => path.join(coverJobDir, c.file));
    runTools(["--contact", path.join(EV, "ms_b7_formats_and_covers.png"), "--cols", "4", "--thumb-w", "340", ...coverPngs]);

    report.formats = fmtResults;
    report.three3d_remaining = threeCases.map((c) => c.id);
    report.section_a_styles = secACases.map((c) => c.id);
    writeJson(path.join(OUT, "summary.json"), report);
    console.log("B7 CLOSEOUT SUMMARY:", JSON.stringify(report, null, 2));
  } finally {
    await r.close();
  }
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
