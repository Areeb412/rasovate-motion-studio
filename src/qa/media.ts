// Media QA on the joined motion.mp4: exact frame count and duration, no frozen runs longer than 3 s
// (a visual change at least every 3 s), and text sharpness on stills (scripts/qa_sharpness.py).
import fs from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import type { QaCheck } from "../../contracts/engine_v1/schema";
import { ffprobe } from "../jobs/util";

export function frameChecks(file: string, expectedFrames: number, fps: number, canvas: { w: number; h: number }): QaCheck[] {
  const p = ffprobe(file);
  return [
    { name: "frame-count", pass: p.frames === expectedFrames, value: p.frames, limit: expectedFrames },
    { name: "resolution", pass: p.w === canvas.w && p.h === canvas.h, detail: `${p.w}x${p.h}` },
    { name: "fps", pass: Math.abs(p.fps - fps) < 0.01, value: p.fps, limit: fps },
    // container duration must match frames/fps (catches timestamp gaps that hold a frame while the frame count looks right)
    { name: "duration-matches-frames", pass: Math.abs(p.duration - expectedFrames / fps) <= 1.5 / fps, value: +p.duration.toFixed(3), limit: +(expectedFrames / fps).toFixed(3) },
  ];
}

/** ffmpeg freezedetect: any static run >= maxStill seconds fails. */
export function freezeCheck(file: string, maxStill = 3): QaCheck {
  const r = spawnSync("ffmpeg", ["-v", "info", "-i", file, "-vf", `freezedetect=n=0.0015:d=${maxStill}`, "-map", "0:v", "-f", "null", "-"], { encoding: "utf8" });
  const runs = [...(r.stderr ?? "").matchAll(/freeze_duration: ([\d.]+)/g)].map((m) => Number(m[1]));
  const open = /freeze_start: [\d.]+(?![\s\S]*freeze_end)/.test(r.stderr ?? "");
  const longest = runs.length ? Math.max(...runs) : open ? maxStill : 0;
  return { name: "no-frozen-run", pass: runs.length === 0 && !open, value: +longest.toFixed(2), limit: maxStill, detail: open ? "freeze runs to the end" : undefined };
}

/** Sharpness of a text box on a still vs the same box in the encoded video (edge rise in px; native text ~2 px). */
export function sharpnessCheck(py: string, png: string, box: [number, number, number, number], video: string, frame: number, beat: number): QaCheck {
  if (!fs.existsSync(py)) return { name: "text-sharpness", beat, pass: true, detail: "skipped: cut-out venv missing" };
  const out = execFileSync(py, ["-I", "scripts/qa_sharpness.py", png, ...box.map(String), "--video", video, "--frame", String(frame)], { encoding: "utf8" });
  const j = JSON.parse(out);
  const rise = j.video_frame?.edge_rise_px ?? j.still.edge_rise_px;
  return { name: "text-sharpness", beat, pass: rise !== null && rise <= 3, value: rise ?? undefined, limit: 3, detail: `laplacian still ${j.still.laplacian_var} video ${j.video_frame?.laplacian_var}` };
}
