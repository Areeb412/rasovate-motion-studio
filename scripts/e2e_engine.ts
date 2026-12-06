// END-TO-END TEST (prompt 3): script -> engine voice + word times -> Motion Studio -> engine public MCP (import motion.mp4,
// voiceover, captions, SFX cues, final render, QA) -> final MP4. Uses only the engine's public MCP tools; never edits engine files.
// Usage: tsx scripts/e2e_engine.ts [--voice rasovate_host_v1] [--job contracts/engine_v1/fixtures/job_30s.json] [--caption-preset NAME]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { Job, SafeZones, type BeatPlan } from "../contracts/engine_v1/schema";
import safeZonesFixture from "../contracts/engine_v1/fixtures/safe_zones_1080x1920.json";
import { loadPack } from "../src/packs/load";
import { runJob } from "../src/jobs/runner";
import { writeJson } from "../src/jobs/util";
import { compileShortsJob, type ShortsFormat } from "../src/formats/shorts";
import shortsFixtures from "../tests/fixtures/shorts_specs.json";

const arg = (k: string, d: string) => {
  const i = process.argv.indexOf(`--${k}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const ENGINE = process.env.MS_ENGINE_DIR ?? path.join(os.homedir(), "projects/rasovate-video-engine");
const voiceId = arg("voice", "rasovate_host_v1");
const shortsFmt = arg("shorts", "") as ShortsFormat | "";
const b5Mode = process.argv.includes("--b5");
const b5Script = "What is inside a phone? 5 layers: Glass, Display, Circuit Board, Battery, and Frame. Meet your brand mascot Raso Bot Mascot: consistent character identity across every scene.";
const base = shortsFmt
  ? compileShortsJob((shortsFixtures as Record<string, unknown>)[shortsFmt]).job
  : b5Mode
  ? Job.parse({
      contract: "engine_v1",
      job_id: "b5_e2e_base",
      client_id: "e2e_b5",
      canvas: { w: 1080, h: 1920, fps: 30 },
      duration_s: 10,
      style_pack: "studio-3d",
      brand_kit: { brand_name: "Rasovate", primary_font: "Space Grotesk", secondary_font: "Inter", accent_color_hex: "#38BDF8", background_color_hex: "#090E1C", text_color_hex: "#F8FAFC", glossary: [] },
      script: b5Script,
      word_times: [{ w: "What", s: 0, e: 0.3 }],
      language: "en",
      mode: "full",
      platforms: ["instagram"],
      safe_zones: SafeZones.parse(safeZonesFixture),
      profile: "final",
      image_gen: false,
      script_approved: true,
    })
  : Job.parse(JSON.parse(fs.readFileSync(arg("job", "contracts/engine_v1/fixtures/job_30s.json"), "utf8")));
const out = path.resolve("out/e2e");
fs.mkdirSync(out, { recursive: true });
const steps: { step: string; ok: boolean; detail?: unknown }[] = [];
const gaps: string[] = [];

async function main() {
  const transport = new StdioClientTransport({ command: path.join(ENGINE, ".venv/bin/rasovate-video"), args: ["mcp"], cwd: ENGINE, stderr: "inherit" });
  const engine = new Client({ name: "motion-studio-e2e", version: "0.2.0" });
  await engine.connect(transport);
  const tools = new Set((await engine.listTools()).tools.map((t) => t.name));
  const call = async (name: string, args: Record<string, unknown>) => {
    if (!tools.has(name)) throw new Error(`engine has no MCP tool ${name}`);
    const r = await engine.callTool({ name, arguments: args }, undefined, { timeout: 1_800_000 });
    const text = (r.content as { type: string; text: string }[]).map((c) => c.text).join("");
    if (r.isError) throw new Error(`${name}: ${text.slice(0, 400)}`);
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  };
  const step = async <T>(name: string, fn: () => Promise<T>): Promise<T | undefined> => {
    try {
      const v = await fn();
      steps.push({ step: name, ok: true });
      return v;
    } catch (e) {
      steps.push({ step: name, ok: false, detail: String((e as Error).message) });
      return undefined;
    }
  };

  // 1. voice from the engine (consented profile), 2. word times from the engine's transcription
  // Engine analyze_media requires a video stream (for 720p proxy) and get_transcript requires a timeline (edit_video),
  // until engine_requests #5 (standalone transcribe_audio) lands. Wrap voice.wav in a tiny dummy MP4 in the upload inbox.
  const tag = `ms_e2e_${Date.now().toString(36)}`;
  const inbox = path.join(ENGINE, "workspace", "uploads", "motion_studio");
  fs.mkdirSync(inbox, { recursive: true });
  const voice = await step("engine.synthesize_voice", () => call("synthesize_voice", { voice_id: voiceId, text: base.script }));
  writeJson(path.join(out, "engine_voice.json"), voice);
  const v = voice as Record<string, string> | undefined;
  const voicePath: string | undefined = v?.output_wav ?? v?.output_path ?? v?.path ?? v?.audio_path;
  if (!voicePath) throw new Error(`no voice path in synthesize_voice result: ${JSON.stringify(voice).slice(0, 300)}`);
  const voiceMux = path.join(inbox, `${tag}_voice.mp4`);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "color=c=black:s=320x180:r=1", "-i", voicePath, "-shortest", "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", voiceMux]);
  const relVoiceMux = path.relative(path.join(ENGINE, "workspace"), voiceMux);
  await step("engine.edit_video(voice)", () => call("edit_video", { input_path: relVoiceMux, project_id: `${tag}_voice`, remove_fillers: false, remove_retakes: false, max_pause_ms: 999999 }));
  const tr = (await step("engine.get_transcript(voice)", () => call("get_transcript", { project_id: `${tag}_voice` }))) as { words: { word: string; start?: number; end?: number; source_start?: number; source_end?: number }[] } | undefined;
  const words = (tr?.words ?? []).map((w) => ({ w: w.word, s: +(w.start ?? w.source_start ?? 0).toFixed(3), e: +(w.end ?? w.source_end ?? 0).toFixed(3) })).filter((w) => w.w && w.e >= w.s);
  if (!words.length) throw new Error("engine returned no word times");
  const duration = +(words[words.length - 1].e + 0.5).toFixed(2);
  const compiledShorts = shortsFmt
    ? compileShortsJob((shortsFixtures as Record<string, unknown>)[shortsFmt], { jobId: tag, clientId: base.client_id, durationSec: duration })
    : null;
  let customPlan: BeatPlan | undefined = compiledShorts?.plan;
  if (b5Mode) {
    const pack3d = loadPack("studio-3d");
    const splitAt = +(duration * 0.52).toFixed(2);
    customPlan = {
      contract: "engine_v1",
      job_id: tag,
      style_pack: pack3d.id,
      pack_version: pack3d.version,
      canvas: { w: 1080, h: 1920, fps: 30 },
      beats: [
        {
          id: 1,
          from: 0,
          to: splitAt,
          words: "What is inside a phone? 5 layers: Glass, Display, Circuit Board, Battery, and Frame.",
          layout: "shorts-top",
          headline: { text: "WHAT IS INSIDE A PHONE" },
          parts: [{ part: "scene-3d", props: { preset: "exploded-view", metric: "5 LAYERS", labels: ["Glass", "Display", "Circuit Board", "Battery", "Frame"], at: 0.1 } }],
          transition_in: "cut",
          sfx: [],
          images: [],
          notes: [],
        },
        {
          id: 2,
          from: splitAt,
          to: duration,
          words: "Meet your brand mascot Raso Bot Mascot: consistent character identity across every scene.",
          layout: "shorts-top",
          headline: { text: "MEET YOUR BRAND MASCOT" },
          parts: [{ part: "presenter-stage", props: { presenterId: "mascot-bot", label: "RASO BOT · MASCOT", line: "Consistent character identity across every scene.", at: 0.1 } }],
          transition_in: "cut",
          sfx: [],
          images: [],
          notes: ["last-beat"],
        },
      ],
    };
  }
  const job = compiledShorts
    ? compiledShorts.job
    : { ...base, job_id: tag, word_times: words, script: b5Mode ? `${b5Script} ${words.map((w) => w.w).join(" ")}` : words.map((w) => w.w).join(" "), duration_s: duration, script_approved: true };
  writeJson(path.join(out, "job.json"), job);

  // 3. Motion Studio
  const t0 = Date.now();
  const res = await runJob(job, { plan: customPlan, onProgress: (m) => console.error(m) });
  steps.push({ step: "motion_studio.runJob", ok: res.status === "done", detail: { status: res.status, frames: res.frames, wall_s: (Date.now() - t0) / 1000 } });
  const msDir = path.resolve("jobs", job.client_id, job.job_id);

  // 4. engine: import silent motion.mp4 as the base video (the file is placed in the engine workspace's upload area: data, not code)
  const motionInWs = path.join(inbox, `${tag}.mp4`);
  fs.copyFileSync(path.join(msDir, "motion.mp4"), motionInWs);
  const project = `${tag}_reel`;
  await step("engine.edit_video(motion.mp4)", () => call("edit_video", { input_path: path.relative(path.join(ENGINE, "workspace"), motionInWs), project_id: project, remove_fillers: false, remove_retakes: false }));
  await step("engine.add_voiceover", () => call("add_voiceover", { project_id: project, start: 0, audio_path: voicePath, duck_dialogue_db: 0 }));
  // Build CaptionSegments from the voiceover word times and push via public update_captions (until engine_requests #1 import_motion_reel lands)
  const capSegs: { segment_id: string; start: number; end: number; text: string; words: { word: string; start: number; end: number; confidence: number }[] }[] = [];
  for (let i = 0; i < words.length; i += 4) {
    const chunk = words.slice(i, i + 4);
    capSegs.push({
      segment_id: `cap_${String(capSegs.length + 1).padStart(3, "0")}`,
      start: chunk[0].s,
      end: Math.max(chunk[chunk.length - 1].e, chunk[0].s + 0.1),
      text: chunk.map((w) => w.w).join(" "),
      words: chunk.map((w) => ({ word: w.w, start: w.s, end: Math.max(w.e, w.s + 0.02), confidence: 1.0 })),
    });
  }
  const capRes = await step("engine.update_captions", () => call("update_captions", { project_id: project, captions: capSegs }));
  if (!capRes) gaps.push("captions from the voiceover: update_captions failed on silent motion reel -> engine_requests #1");
  await step("engine.set_caption_preset", () => call("set_caption_preset", { project_id: project, preset_name: arg("caption-preset", "clean_karaoke") }));
  const cues = JSON.parse(fs.readFileSync(path.join(msDir, "sfx_cues.json"), "utf8")).cues as { t: number; kind: string; gain_db: number }[];
  const kindMap: Record<string, string> = { whoosh: "whoosh", pop: "pop", tick: "click", hit: "hit", chime: "chime", riser: "riser" };
  for (const [idx, c] of cues.entries()) await step(`engine.add_sfx_event(${c.kind}@${c.t})`, () => call("add_sfx_event", { project_id: project, sfx_event: { sfx_id: `ms_sfx_${idx + 1}`, kind: kindMap[c.kind] ?? "pop", time_sec: c.t, gain_db: Math.max(-36, Math.min(6, c.gain_db)) } }));
  const final = await step("engine.render_final", () => call("render_final", { project_id: project, burn_captions: true }));
  writeJson(path.join(out, "engine_render.json"), final);
  const qa = await step("engine.inspect_quality", () => call("inspect_quality", { project_id: project, target: "final" }));
  writeJson(path.join(out, "engine_qa.json"), qa);
  await engine.close();

  const report = { tag, ms_result: res, steps, gaps, engine_qa_pass: (qa as { passed?: boolean; pass?: boolean } | undefined)?.passed ?? (qa as { pass?: boolean } | undefined)?.pass ?? null };
  writeJson(path.join(out, "report.json"), report);
  console.log(JSON.stringify({ steps: steps.map((s) => `${s.ok ? "ok  " : "FAIL"} ${s.step}${s.ok ? "" : " :: " + String(s.detail).slice(0, 160)}`), gaps, engine_qa_pass: report.engine_qa_pass }, null, 1));
  process.exit(0);
}

main().catch((e) => {
  writeJson(path.join(out, "report.json"), { error: String(e?.message ?? e), steps, gaps });
  console.error(e?.message ?? e);
  process.exit(1);
});
