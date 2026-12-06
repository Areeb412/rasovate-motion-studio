// Content area from the engine's safe zones (caption band + platform UI zones for every target platform).
import type { Canvas, Rect, SafeZones } from "../../contracts/engine_v1/schema";

export type Box = { x: number; y: number; w: number; h: number };

/** Largest centred rectangle free of the caption band and every selected platform's UI zones, inside the margin. */
export function contentArea(canvas: Canvas, zones: SafeZones, platforms: string[]): Box {
  const m = zones.margin_px;
  let x0 = m, y0 = m, x1 = canvas.w - m, y1 = canvas.h - m;
  const rects: Rect[] = [zones.caption_band, ...platforms.flatMap((p) => zones.platform[p] ?? [])];
  for (const r of rects) {
    const fullWidth = r.x0 <= 0 + 1 && r.x1 >= canvas.w - 1;
    const fullHeight = r.y0 <= 0 + 1 && r.y1 >= canvas.h - 1;
    if (fullWidth) {
      // a horizontal band: trim from the top or the bottom, whichever side it sits on
      if (r.y1 <= canvas.h / 2) y0 = Math.max(y0, r.y1);
      else y1 = Math.min(y1, r.y0);
    } else if (fullHeight || r.x0 >= canvas.w / 2) {
      // a right rail: trim the right edge only where the rail overlaps the remaining vertical range
      if (r.y1 > y0 && r.y0 < y1) x1 = Math.min(x1, r.x0);
    } else if (r.x1 <= canvas.w / 2) {
      if (r.y1 > y0 && r.y0 < y1) x0 = Math.max(x0, r.x1);
    }
  }
  return { x: x0, y: y0, w: Math.max(0, x1 - x0), h: Math.max(0, y1 - y0) };
}

export const intersects = (a: Box, b: Box): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
export const inside = (a: Box, outer: Box, tol = 0.5): boolean =>
  a.x >= outer.x - tol && a.y >= outer.y - tol && a.x + a.w <= outer.x + outer.w + tol && a.y + a.h <= outer.y + outer.h + tol;
export const rectToBox = (r: Rect): Box => ({ x: r.x0, y: r.y0, w: r.x1 - r.x0, h: r.y1 - r.y0 });
