// Pure browser-safe deterministic viseme timeline (9 Rhubarb mouth shapes A..H, X). Zero Node imports.
import type { WordTime } from "../../contracts/engine_v1/schema";

export type VisemeShape = "X" | "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H";
export type VisemeCue = { start: number; end: number; shape: VisemeShape };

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
      cues.push({ start: +(s + idx * step).toFixed(3), end: +(s + (idx + 1) * step).toFixed(3), shape });
    });
    cursor = e;
  }
  const end = durationSec ?? cursor;
  if (end > cursor + 0.02) cues.push({ start: +cursor.toFixed(3), end: +end.toFixed(3), shape: "X" });
  return cues;
}

export function visemeAtFrame(cues: VisemeCue[], frame: number, fps: number): VisemeShape {
  const t = frame / Math.max(1, fps);
  for (const c of cues) {
    if (t >= c.start && t < c.end) return c.shape;
  }
  return "X";
}
