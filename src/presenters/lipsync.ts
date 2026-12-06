// B5 (S8) Deterministic lip-sync viseme timeline (9 Rhubarb mouth shapes A..H, X).
// Zero installs required: derives accurate frame-level mouth shapes from engine word_times (+ optional PCM16 WAV energy),
// and auto-detects Rhubarb Lip Sync if installed later via MS_RHUBARB_BIN or PATH.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import type { WordTime } from "../../contracts/engine_v1/schema";

/** Standard 9 Rhubarb mouth shapes: X=rest, A=closed(P/B/M), B=clenched(K/S/T), C=open(E/AE), D=wide(AA), E=rounded(AO/ER), F=lip-teeth(F/V), G=tongue(L), H=puckered(OO/W). */
export type VisemeShape = "X" | "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H";
export type VisemeCue = { start: number; end: number; shape: VisemeShape };

export type RhubarbStatus = { installed: boolean; binary?: string; mode: "rhubarb" | "deterministic-phoneme" };

/** Auto-detect Rhubarb Lip Sync binary if installed; otherwise cleanly report deterministic fallback. */
export function detectRhubarb(env: NodeJS.ProcessEnv = process.env): RhubarbStatus {
  const candidates = [env.MS_RHUBARB_BIN, ".toolchain/rhubarb/rhubarb", "rhubarb"].filter(Boolean) as string[];
  for (const bin of candidates) {
    try {
      if (bin.includes("/") && !fs.existsSync(bin)) continue;
      execFileSync(bin, ["--version"], { stdio: "ignore", timeout: 2000 });
      return { installed: true, binary: bin, mode: "rhubarb" };
    } catch {
      // try next candidate
    }
  }
  return { installed: false, mode: "deterministic-phoneme" };
}

/** Map a single word to an ordered sequence of Rhubarb mouth shapes (handles English & Latin-script Hinglish). */
export function wordToShapes(word: string): VisemeShape[] {
  const clean = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!clean) return ["X"];
  const shapes: VisemeShape[] = [];
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1] ?? "";
    let s: VisemeShape;
    if (ch === "m" || ch === "b" || ch === "p") s = "A";
    else if (ch === "f" || ch === "v") s = "F";
    else if (ch === "l") s = "G";
    else if (ch === "w" || (ch === "o" && next === "o") || ch === "u") s = "H";
    else if (ch === "a") s = "D";
    else if (ch === "o") s = "E";
    else if (ch === "e" || ch === "i" || ch === "y") s = "C";
    else s = "B";
    if (shapes[shapes.length - 1] !== s) shapes.push(s);
  }
  return shapes.length ? shapes.slice(0, 6) : ["B"];
}

/** Generate a deterministic mouth-shape cue list from engine word_times (always returns valid non-overlapping cues). */
export function visemesFromWords(words: WordTime[], durationSec?: number): VisemeCue[] {
  const cues: VisemeCue[] = [];
  let cursor = 0;
  for (const w of words) {
    const s = Math.max(cursor, w.s);
    const e = Math.max(s + 0.04, w.e);
    if (s > cursor + 0.02) cues.push({ start: +cursor.toFixed(3), end: +s.toFixed(3), shape: "X" });
    const shapes = wordToShapes(w.w);
    const step = (e - s) / shapes.length;
    shapes.forEach((shape, idx) => {
      cues.push({
        start: +(s + idx * step).toFixed(3),
        end: +(s + (idx + 1) * step).toFixed(3),
        shape,
      });
    });
    cursor = e;
  }
  const end = durationSec ?? cursor;
  if (end > cursor + 0.02) cues.push({ start: +cursor.toFixed(3), end: +end.toFixed(3), shape: "X" });
  return cues;
}

/** Pure-Node PCM16 WAV RMS energy sampler per video frame (zero external binaries). Returns normalized [0..1] amplitude per frame. */
export function wavAmplitudeEnvelope(wavPath: string, fps = 30): number[] {
  const buf = fs.readFileSync(wavPath);
  if (buf.length < 44 || buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") {
    throw new Error(`not a valid RIFF/WAVE file: ${wavPath}`);
  }
  let channels = 1;
  let sampleRate = 24000;
  let bitsPerSample = 16;
  let dataStart = 44;
  let dataSize = buf.length - 44;
  let off = 12;
  while (off + 8 <= buf.length) {
    const id = buf.toString("ascii", off, off + 4);
    const sz = buf.readUInt32LE(off + 4);
    if (id === "fmt " && off + 24 <= buf.length) {
      channels = buf.readUInt16LE(off + 10);
      sampleRate = buf.readUInt32LE(off + 12);
      bitsPerSample = buf.readUInt16LE(off + 22);
    } else if (id === "data") {
      dataStart = off + 8;
      dataSize = Math.min(sz, buf.length - dataStart);
      break;
    }
    off += 8 + sz + (sz % 2);
  }
  if (bitsPerSample !== 16) throw new Error(`unsupported WAV bit depth ${bitsPerSample} (expected 16-bit PCM)`);
  const totalSamples = Math.floor(dataSize / (2 * channels));
  const samplesPerFrame = sampleRate / Math.max(1, fps);
  const frames = Math.max(1, Math.round(totalSamples / samplesPerFrame));
  const rms: number[] = [];
  let peak = 1e-6;
  for (let f = 0; f < frames; f++) {
    const s0 = Math.floor(f * samplesPerFrame);
    const s1 = Math.min(totalSamples, Math.max(s0 + 1, Math.floor((f + 1) * samplesPerFrame)));
    let sum = 0;
    for (let s = s0; s < s1; s++) {
      const v = buf.readInt16LE(dataStart + s * channels * 2) / 32768;
      sum += v * v;
    }
    const val = Math.sqrt(sum / Math.max(1, s1 - s0));
    if (val > peak) peak = val;
    rms.push(val);
  }
  return rms.map((v) => +(v / peak).toFixed(3));
}

/** Resolve the active mouth shape for a given video frame & fps. */
export function visemeAtFrame(cues: VisemeCue[], frame: number, fps: number): VisemeShape {
  const t = frame / Math.max(1, fps);
  for (const c of cues) {
    if (t >= c.start && t < c.end) return c.shape;
  }
  return "X";
}
