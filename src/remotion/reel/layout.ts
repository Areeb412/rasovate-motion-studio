// Layout regions inside the content area (which already excludes caption band and platform UI zones).
import type { Box } from "../../plan/zones";
import type { Tokens } from "../../packs/types";

export type Regions = { headline: Box; visual: Box; headlineSize: number; align: "left" | "center" };

function countLines(text: string, width: number, size: number, perEm: number): number {
  const words = text.split(/\s+/).filter(Boolean);
  let lines = 1;
  let line = 0;
  for (const w of words) {
    const wlen = (w.length + 1) * perEm * size;
    if (line + wlen > width && line > 0) {
      lines++;
      line = wlen;
    } else line += wlen;
  }
  return lines;
}

/** Deterministic font-size fit: shrink until the text fits in `maxLines` at ~0.56 em average glyph width. */
export function fitSize(text: string, width: number, start: number, min: number, maxLines: number, perEm = 0.56): number {
  for (let size = start; size >= min; size -= 2) {
    if (countLines(text, width, size, perEm) <= maxLines) return size;
  }
  return min;
}

export function regions(layout: string, area: Box, text: string, t: Tokens): Regions {
  const min = Math.max(t.type.minText, Math.round(t.type.headline * 0.55));
  const perEm = t.type.uppercase ? 0.64 : t.fonts.display === "Fredoka" ? 0.62 : 0.56;
  // Landscape (16:9): headline left half vertically centered, visual right half vertically centered
  if (area.w > 1.2 * area.h) {
    const gap = 56;
    const leftW = Math.round((area.w - gap) * 0.48);
    const rightW = area.w - gap - leftW;
    const maxLines = layout === "hook-center" ? 4 : 3;
    const start = layout === "hook-center" ? t.type.headlineHook : t.type.headline;
    const size = fitSize(text, leftW, start, min, maxLines, perEm);
    const lines = Math.max(2, countLines(text, leftW, size, perEm));
    const hh = Math.min(area.h, Math.ceil(size * 1.16 * lines));
    const hy = area.y + Math.max(0, Math.round((area.h - hh) * 0.45));
    return {
      headline: { x: area.x, y: hy, w: leftW, h: hh },
      visual: { x: area.x + leftW + gap, y: area.y, w: rightW, h: area.h },
      headlineSize: size,
      align: "left",
    };
  }
  // Square (1:1) and portrait feed (4:5): balanced stacked layout filling full height cleanly
  if (area.h <= area.w * 1.35) {
    const maxLines = 3;
    const headMaxH = Math.round(area.h * 0.36);
    const start = Math.min(layout === "hook-center" ? t.type.headlineHook : t.type.headline, Math.floor(headMaxH / (1.16 * maxLines)));
    const size = fitSize(text, area.w, Math.max(min, start), min, maxLines, perEm);
    const lines = Math.max(1, countLines(text, area.w, size, perEm));
    const hh = Math.min(headMaxH, Math.ceil(size * 1.16 * lines));
    const top = area.y + 24;
    const vy = top + hh + 42;
    return {
      headline: { x: area.x, y: top, w: area.w, h: hh },
      visual: { x: area.x, y: vy, w: area.w, h: Math.max(0, area.y + area.h - vy) },
      headlineSize: size,
      align: "left",
    };
  }
  if (layout === "shorts-top") {
    const maxLines = 2;
    const start = Math.min(t.type.headlineHook, 78);
    const size = fitSize(text, area.w, start, min, maxLines, perEm);
    const lines = Math.max(maxLines, countLines(text, area.w, size, perEm));
    const hh = Math.ceil(size * 1.18 * lines);
    const top = area.y + 8;
    const vy = top + hh + 24;
    return { headline: { x: area.x, y: top, w: area.w, h: hh }, visual: { x: area.x, y: vy, w: area.w, h: Math.max(0, area.y + area.h - vy) }, headlineSize: size, align: "center" };
  }
  if (layout === "hook-center") {
    const size = fitSize(text, area.w, t.type.headlineHook, min, 4, perEm);
    const hh = Math.ceil(size * 1.15 * 4);
    const y = area.y + Math.max(0, Math.round(area.h * 0.14));
    return { headline: { x: area.x, y, w: area.w, h: hh }, visual: { x: area.x, y: y + hh + 48, w: area.w, h: Math.max(0, area.y + area.h - (y + hh + 48)) }, headlineSize: size, align: "left" };
  }
  const maxLines = 3;
  const size = fitSize(text, area.w, t.type.headline, min, maxLines, perEm);
  const hh = Math.ceil(size * 1.14 * maxLines);
  const top = area.y + 24;
  const vy = top + hh + 52;
  return { headline: { x: area.x, y: top, w: area.w, h: hh }, visual: { x: area.x, y: vy, w: area.w, h: Math.max(0, area.y + area.h - vy) }, headlineSize: size, align: "left" };
}
