// DOM QA from probe logs (doc 29 s7, doc 28 s9): text inside the safe content area and the frame, minimum size,
// no text-on-text overlap, words land within +-2 frames of their spoken time, grounded words only, contrast.
import type { BeatPlan, Job, QaCheck } from "../../contracts/engine_v1/schema";
import type { Pack } from "../packs/types";
import type { Box } from "../plan/zones";
import { makeGrounding } from "../plan/grounding";
import { bare, wordFrame } from "../plan/words";
import { beatFrames, type ProbeFrame, type ProbeText } from "../remotion/reel/frames";

const VISIBLE = 0.05;
const vis = (t: ProbeText) => t.opacity > VISIBLE && t.w > 0 && t.h > 0 && t.text.length > 0;

// --- colour + contrast (WCAG 2.x) ---
function parseColor(c: string): [number, number, number] | null {
  const m = c.match(/rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  const h = c.match(/^#([0-9a-f]{6})$/i);
  if (h) return [0, 2, 4].map((i) => parseInt(h[1].slice(i, i + 2), 16)) as [number, number, number];
  return null;
}
const lum = ([r, g, b]: [number, number, number]) => {
  const f = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
export const contrast = (a: string, b: string): number | null => {
  const x = parseColor(a), y = parseColor(b);
  if (!x || !y) return null;
  const [l1, l2] = [lum(x), lum(y)].sort((p, q) => q - p);
  return (l1 + 0.05) / (l2 + 0.05);
};

const overlapArea = (a: ProbeText, b: ProbeText) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

export type QaInput = { job: Job; plan: BeatPlan; pack: Pack; area: Box; fps: number; probes: ProbeFrame[]; canvas: { w: number; h: number } };

export function analyzeProbes(q: QaInput): QaCheck[] {
  const checks: QaCheck[] = [];
  const g = makeGrounding({ script: q.job.script, brandTerms: [q.job.brand_kit.brand_name ?? "", ...q.job.brand_kit.glossary.map((t) => t.term)].filter(Boolean) });
  const tol = 2;
  const beatStart = new Map(q.plan.beats.map((b) => [b.id, beatFrames(b, q.fps).start]));

  for (const b of q.plan.beats) {
    const frames = q.probes.filter((p) => p.beat === b.id);
    let outArea = 0, outFrame = 0, small = 0, overlaps = 0, lowContrast = 0, ungrounded = 0;
    let worstContrast = Infinity;
    const ungroundedTokens = new Set<string>();
    const ex: Record<string, string> = {}; // first example per check, for humans and for the fix loop
    const note = (k: string, t: ProbeText, f: number) => {
      if (!ex[k]) ex[k] = `"${t.text}" (${t.slot}) frame ${f} at ${t.x},${t.y} ${t.w}x${t.h}`;
    };
    const firstSeen = new Map<string, number>(); // key: wordStart|text -> first local frame visible
    // text moving with an in-beat transition (push/slide/wipe) is in motion, not placed: frame/area/overlap are checked at rest
    const moving = b.transition_in === "cut" ? 0 : q.pack.motion.transitionFrames;
    for (const fr of frames) {
      const shown = fr.texts.filter(vis);
      const atRest = fr.f >= moving;
      for (const t of shown) {
        const inFrame = t.x >= -tol && t.y >= -tol && t.x + t.w <= q.canvas.w + tol && t.y + t.h <= q.canvas.h + tol;
        if (!atRest) {
          // timing still counts below; placement is judged once the transition has finished
        } else if (!inFrame) {
          outFrame++;
          note("frame", t, fr.f);
        } else if (t.x < q.area.x - tol || t.y < q.area.y - tol || t.x + t.w > q.area.x + q.area.w + tol || t.y + t.h > q.area.y + q.area.h + tol) {
          outArea++;
          note("area", t, fr.f);
        }
        if (t.fontPx < q.pack.tokens.type.minText) {
          small++;
          note("small", t, fr.f);
        }
        const c = contrast(t.color, t.bg || q.pack.tokens.colors.bg);
        if (c !== null) {
          worstContrast = Math.min(worstContrast, c);
          if (c < (t.fontPx >= 32 ? 3 : 4.5)) {
            lowContrast++;
            if (!ex.contrast) ex.contrast = `"${t.text}" ${t.color} on ${t.bg || q.pack.tokens.colors.bg} = ${c.toFixed(2)}`;
          }
        }
        for (const issue of g.check(t.text)) {
          ungrounded++;
          ungroundedTokens.add(issue.token);
        }
        if (t.slot === "headline-word" && t.wordStart !== undefined) {
          const key = `${t.wordStart}|${t.text}`;
          if (!firstSeen.has(key)) firstSeen.set(key, fr.f);
        }
      }
      if (atRest) for (let i = 0; i < shown.length; i++)
        for (let j = i + 1; j < shown.length; j++) {
          const a = shown[i], c = shown[j];
          if (a.slot === c.slot && a.slot === "headline-word") continue;
          const area = overlapArea(a, c);
          if (area > 0.04 * Math.min(a.w * a.h, c.w * c.h)) {
            overlaps++;
            if (!ex.overlap) ex.overlap = `"${a.text}" (${a.slot}) x "${c.text}" (${c.slot}) frame ${fr.f}`;
          }
        }
    }
    // timing: each spoken word appears within +-2 frames of its word time (global frames, independent of the probe's own offsets)
    const words = q.job.word_times.filter((w) => w.s >= b.from - 1e-6 && w.s < b.to - 1e-6);
    let worst = 0, missing = 0;
    const start = beatStart.get(b.id)!;
    for (const w of words) {
      const expected = wordFrame(w.s, q.fps);
      const local = wordFrame(+(w.s - b.from).toFixed(3), q.fps); // same rounding as BeatView
      const seen = [...firstSeen.entries()].find(([k]) => k.startsWith(`${local}|`) && bare(k.split("|")[1]) === bare(w.w));
      if (!seen) {
        missing++;
        if (!ex.missing) ex.missing = `"${w.w}" at ${w.s}s (local frame ${local})`;
        continue;
      }
      worst = Math.max(worst, Math.abs(start + seen[1] - expected));
    }
    const n = frames.length || 1;
    checks.push({ name: "probe-coverage", beat: b.id, pass: frames.length >= beatFrames(b, q.fps).duration, value: frames.length, limit: beatFrames(b, q.fps).duration });
    checks.push({ name: "text-inside-frame", beat: b.id, pass: outFrame === 0, value: outFrame, detail: ex.frame });
    checks.push({ name: "text-inside-safe-area", beat: b.id, pass: outArea === 0, value: outArea, detail: ex.area ?? "caption band + platform UI zones + margin" });
    checks.push({ name: "min-text-size", beat: b.id, pass: small === 0, value: small, limit: q.pack.tokens.type.minText, detail: ex.small });
    checks.push({ name: "text-overlap", beat: b.id, pass: overlaps === 0, value: overlaps, detail: ex.overlap });
    checks.push({ name: "contrast", beat: b.id, pass: lowContrast === 0, value: Number.isFinite(worstContrast) ? +worstContrast.toFixed(2) : undefined, limit: 3, detail: ex.contrast });
    checks.push({ name: "grounded-words", beat: b.id, pass: ungrounded === 0, value: ungrounded, detail: ungrounded ? [...ungroundedTokens].join(",") : undefined });
    checks.push({ name: "word-timing", beat: b.id, pass: missing === 0 && worst <= 2, value: worst, limit: 2, detail: missing ? `${missing} spoken words never shown, e.g. ${ex.missing}` : undefined });
    void n;
  }
  return checks;
}
