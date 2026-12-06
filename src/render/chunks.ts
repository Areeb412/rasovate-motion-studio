// Per-beat chunks with an input-hash cache, then an exact-frame join (doc 29 s5 steps 6 and 8; doc 30 S5).
// A beat whose inputs (beat, its words, pack, zones, canvas, profile, code) are unchanged is never rendered again:
// revisions re-render only the changed beat, and drafts/finals have separate cache keys.
// Consecutive uncached beats render in ONE pass (one page setup) with keyframes forced at every beat start, then
// ffmpeg's segment muxer splits the file losslessly into per-beat cache entries. If a split is not frame-exact the
// run falls back to rendering beat by beat. Every chunk uses one time base (1/90000, as Remotion writes), so chunks
// from different renders concatenate without timestamp gaps.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import type { BeatPlan, SafeZones, WordTime } from "../../contracts/engine_v1/schema";
import type { Pack } from "../packs/types";
import type { Renderer } from "./renderer";
import { ENCODER_VERSION } from "./remotion";
import { codeHash, ffprobe, sha, writeJson, readJson } from "../jobs/util";
import { QA_TAG, beatFrames, type ProbeFrame } from "../remotion/reel/frames";

export type ChunkInput = {
  plan: BeatPlan;
  words: WordTime[];
  pack: Pack;
  zones: SafeZones;
  platforms: string[];
  profile: "draft" | "final";
  cacheDir: string;
  workDir: string;
  concurrency?: number;
  /** false = always one render per beat (used by tests and as the fallback) */
  batch?: boolean;
};

export type ChunkResult = { beat: number; file: string; frames: number; start: number; cached: boolean; ms: number; probes: ProbeFrame[] };

export function beatKey(i: ChunkInput, beatIndex: number): string {
  const b = i.plan.beats[beatIndex];
  const words = i.words.filter((w) => w.s >= b.from - 1e-6 && w.s < b.to - 1e-6);
  const fps = i.profile === "draft" ? 15 : i.plan.canvas.fps;
  return sha({ v: 2, enc: ENCODER_VERSION, code: codeHash(), b, words, pack: i.pack, zones: i.zones, platforms: [...i.platforms].sort(), canvas: i.plan.canvas, fps, profile: i.profile });
}

type Slot = { k: number; id: number; start: number; duration: number; key: string; file: string; probeFile: string };

export async function renderChunks(r: Renderer, i: ChunkInput, onBeat?: (res: ChunkResult) => void): Promise<ChunkResult[]> {
  fs.mkdirSync(i.cacheDir, { recursive: true });
  fs.mkdirSync(i.workDir, { recursive: true });
  const fps = i.profile === "draft" ? 15 : i.plan.canvas.fps;
  const inputProps = { plan: i.plan, words: i.words, pack: i.pack, zones: i.zones, platforms: i.platforms, qa: true };
  const slots: Slot[] = i.plan.beats.map((b, k) => {
    const { start, duration } = beatFrames(b, fps);
    const key = beatKey(i, k);
    return { k, id: b.id, start, duration, key, file: path.join(i.cacheDir, `${key}.mp4`), probeFile: path.join(i.cacheDir, `${key}.qa.json`) };
  });
  const cached = (s: Slot) => fs.existsSync(s.file) && fs.existsSync(s.probeFile);
  const results = new Map<number, ChunkResult>();
  const emit = (res: ChunkResult) => {
    results.set(res.beat, res);
    onBeat?.(res);
  };
  for (const s of slots.filter(cached)) emit({ beat: s.id, file: s.file, frames: s.duration, start: s.start, cached: true, ms: 0, probes: readJson<ProbeFrame[]>(s.probeFile) });

  // runs of consecutive uncached beats
  const runs: Slot[][] = [];
  for (const s of slots) {
    if (cached(s)) continue;
    const last = runs[runs.length - 1];
    if (last && last[last.length - 1].k === s.k - 1 && i.batch !== false) last.push(s);
    else runs.push([s]);
  }

  const renderRange = async (run: Slot[], tag: string) => {
    const probes: ProbeFrame[] = [];
    const first = run[0].start;
    const last = run[run.length - 1];
    const tmp = path.join(i.workDir, `run_${tag}.mp4`);
    const v = await r.renderVideo({
      compositionId: "MotionReel",
      inputProps,
      outFile: tmp,
      profile: i.profile,
      frameRange: [first, last.start + last.duration - 1],
      concurrency: i.concurrency,
      // half a frame early: the encoder keys the first frame whose pts >= t, so this lands exactly on frame N despite float pts
      keyframesAt: run.length > 1 ? run.map((s) => Math.max(0, (s.start - first - 0.5) / fps)) : undefined,
      onLog: (t) => {
        const at = t.indexOf(QA_TAG);
        if (at >= 0) probes.push(JSON.parse(t.slice(at + QA_TAG.length)) as ProbeFrame);
      },
    });
    return { tmp, probes, ms: v.ms };
  };

  const store = (s: Slot, file: string, probes: ProbeFrame[], ms: number) => {
    const got = ffprobe(file).frames;
    if (got !== s.duration) throw new Error(`beat ${s.id}: ${got} frames, expected ${s.duration}`);
    const mine = probes.filter((p) => p.beat === s.id).sort((a, b) => a.f - b.f);
    fs.copyFileSync(file, s.file);
    writeJson(s.probeFile, mine);
    emit({ beat: s.id, file: s.file, frames: s.duration, start: s.start, cached: false, ms, probes: mine });
  };

  for (const [n, run] of runs.entries()) {
    const { tmp, probes, ms } = await renderRange(run, String(n));
    if (run.length === 1) {
      store(run[0], tmp, probes, ms);
      continue;
    }
    // lossless split at the forced keyframes; verify every piece, else fall back to per-beat renders for this run
    const segDir = path.join(i.workDir, `seg_${n}`);
    fs.rmSync(segDir, { recursive: true, force: true });
    fs.mkdirSync(segDir, { recursive: true });
    const cuts = run.slice(1).map((s) => s.start - run[0].start);
    let ok = true;
    try {
      execFileSync("ffmpeg", ["-v", "error", "-y", "-i", tmp, "-map", "0:v", "-c", "copy", "-f", "segment", "-segment_frames", cuts.join(","), "-reset_timestamps", "1", "-segment_format_options", "video_track_timescale=90000", path.join(segDir, "%03d.mp4")]);
      const pieces = fs.readdirSync(segDir).filter((f) => f.endsWith(".mp4")).sort();
      if (pieces.length !== run.length) ok = false;
      else pieces.forEach((f, j) => (ok = ok && ffprobe(path.join(segDir, f)).frames === run[j].duration));
      if (ok) {
        const each = Math.round(ms / run.length);
        pieces.forEach((f, j) => store(run[j], path.join(segDir, f), probes, each));
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      for (const s of run) {
        const one = await renderRange([s], `${n}_${s.id}`);
        store(s, one.tmp, one.probes, one.ms);
      }
    }
  }
  return slots.map((s) => results.get(s.id)!);
}

/** Concatenate chunks without re-encoding; verify the exact total frame count. */
export function joinChunks(chunks: ChunkResult[], outFile: string, expectedFrames: number): { frames: number } {
  const list = path.join(path.dirname(outFile), "concat.txt");
  fs.writeFileSync(list, chunks.map((c) => `file '${path.resolve(c.file).replace(/'/g, "'\\''")}'`).join("\n") + "\n");
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", "-an", "-video_track_timescale", "90000", "-movflags", "+faststart", outFile]);
  const pr = ffprobe(outFile);
  if (pr.frames !== expectedFrames) throw new Error(`joined ${pr.frames} frames, expected ${expectedFrames}`);
  const frames = pr.frames;
  return { frames };
}
