// Output formats per platform (B2b): 9:16 reel, 1:1, 4:5, 16:9. Safe zones come from the engine for the exact canvas
// when it provides them (engine_requests #2); otherwise the 9:16 reference zones are mapped proportionally and
// platform UI zones are kept only where that platform shows that format with an overlay.
import type { Canvas, Rect, SafeZones } from "../../contracts/engine_v1/schema";

export const FORMATS = {
  "9:16": { w: 1080, h: 1920 },
  "4:5": { w: 1080, h: 1350 },
  "1:1": { w: 1080, h: 1080 },
  "16:9": { w: 1920, h: 1080 },
} as const;
export type Format = keyof typeof FORMATS;

export const canvasFor = (f: Format, fps: Canvas["fps"] = 30): Canvas => ({ ...FORMATS[f], fps });

/** Which platform overlays apply to a format (feed posts in 4:5/1:1 have no reel UI on top; 16:9 is YouTube/LinkedIn). */
const OVERLAYS: Record<Format, string[]> = {
  "9:16": ["instagram", "tiktok", "youtube_shorts"],
  "4:5": [],
  "1:1": [],
  "16:9": [],
};

const scaleRect = (r: Rect, sx: number, sy: number): Rect => ({ x0: Math.round(r.x0 * sx), y0: Math.round(r.y0 * sy), x1: Math.round(r.x1 * sx), y1: Math.round(r.y1 * sy) });

export function zonesFor(ref: SafeZones, refCanvas: { w: number; h: number }, target: Canvas, format: Format): SafeZones {
  if (target.w === refCanvas.w && target.h === refCanvas.h) return ref;
  const sx = target.w / refCanvas.w;
  const sy = target.h / refCanvas.h;
  // the engine's caption band keeps its height in pixels and sits at the same relative position from the bottom
  const bandH = ref.caption_band.y1 - ref.caption_band.y0;
  const bottomGap = refCanvas.h - ref.caption_band.y1;
  const y1 = Math.round(target.h - bottomGap * Math.min(sx, sy));
  const caption_band = { x0: 0, x1: target.w, y1, y0: Math.max(0, Math.round(y1 - bandH * Math.min(1, sy * 1.2))) };
  const platform: Record<string, Rect[]> = {};
  for (const p of OVERLAYS[format]) if (ref.platform[p]) platform[p] = ref.platform[p].map((r) => scaleRect(r, sx, sy));
  return { source: ref.source, margin_px: Math.round(ref.margin_px * Math.min(sx, sy, 1)), caption_band, platform };
}

/** Platforms to protect for a format: only those whose overlay applies. */
export const overlaysFor = (format: Format, platforms: string[]) => platforms.filter((p) => OVERLAYS[format].includes(p));

export function formatOf(c: { w: number; h: number }): Format {
  const r = c.w / c.h;
  if (r > 1.5) return "16:9";
  if (r > 0.95) return "1:1";
  if (r > 0.7) return "4:5";
  return "9:16";
}
