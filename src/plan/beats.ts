// Beat planner (doc 29 s5 step 1): word times -> beats of about 1.5-3 s on phrase boundaries.
// Rules: close a beat at punctuation or a pause once it is at least `min` long; never exceed `max` unless one
// word is longer; when a phrase runs past `max` with no boundary, split at the largest gap; merge a short tail.
import type { WordTime } from "../../contracts/engine_v1/schema";

export type PlannedBeat = { id: number; from: number; to: number; first: number; last: number; text: string };
export type BeatOptions = { min?: number; max?: number; maxHard?: number; pause?: number; duration?: number; weakMin?: number };

const PUNCT = /[.!?;:,।…—]$/u; // includes Devanagari danda
const STRONG = /[.!?।…]$/u; // sentence ends

export function planBeats(words: WordTime[], opts: BeatOptions = {}): PlannedBeat[] {
  const min = opts.min ?? 1.5;
  const max = opts.max ?? 3.0;
  // a sentence may run to maxHard rather than be cut mid-phrase (doc 29: never cut mid-phrase)
  const maxHard = opts.maxHard ?? 4.0;
  const pause = opts.pause ?? 0.3;
  if (!words.length) return [];
  const gapAfter = (i: number) => (i + 1 < words.length ? words[i + 1].s - words[i].e : Infinity);
  // sentence ends close a beat at `min`; commas and pauses only at `weakMin`, so short lists stay in one beat
  const weakMin = opts.weakMin ?? 2.4;
  const isBoundary = (i: number, span: number) => (STRONG.test(words[i].w) && span >= min) || ((PUNCT.test(words[i].w) || gapAfter(i) >= pause) && span >= weakMin);

  const sentenceEndWithin = (from: number, k: number): boolean => {
    for (let j = k; j < words.length && words[j].e - words[from].s <= maxHard; j++) if (STRONG.test(words[j].w)) return true;
    return false;
  };

  const groups: [number, number][] = [];
  let start = 0;
  for (let i = 0; i < words.length; i++) {
    const span = words[i].e - words[start].s;
    const nextSpan = i + 1 < words.length ? words[i + 1].e - words[start].s : 0;
    if (isBoundary(i, span)) {
      groups.push([start, i]);
      start = i + 1;
    } else if (nextSpan > max && i + 1 < words.length && !sentenceEndWithin(start, i + 1)) {
      // must split inside [start, i]: pick the largest gap that leaves both sides >= min when possible
      let best = i;
      let bestScore = -Infinity;
      for (let k = start; k <= i; k++) {
        const left = words[k].e - words[start].s;
        const right = words[i + 1].e - words[k + 1 < words.length ? k + 1 : k].s;
        const score = (STRONG.test(words[k].w) ? 3 : PUNCT.test(words[k].w) ? 1.5 : 0) + gapAfter(k) + (left >= min ? 1 : -4) - (right < 0.6 ? 2 : 0) - Math.abs(left - (words[i].e - words[start].s) / 2) * 0.3;
        if (score > bestScore) {
          bestScore = score;
          best = k;
        }
      }
      groups.push([start, best]);
      start = best + 1;
      i = best;
    }
  }
  if (start < words.length) groups.push([start, words.length - 1]);

  // merge a tail shorter than min into the previous beat when that keeps it within max + 1 s
  if (groups.length > 1) {
    const [s, e] = groups[groups.length - 1];
    if (words[e].e - words[s].s < min) {
      const [ps] = groups[groups.length - 2];
      if (words[e].e - words[ps].s <= max + 1) {
        groups.splice(groups.length - 2, 2, [ps, e]);
      }
    }
  }

  const end = opts.duration ?? words[words.length - 1].e + 0.3;
  return groups.map(([a, b], idx) => {
    const from = idx === 0 ? 0 : +words[a].s.toFixed(3);
    const to = idx === groups.length - 1 ? +end.toFixed(3) : +words[groups[idx + 1][0]].s.toFixed(3);
    return { id: idx + 1, from, to, first: a, last: b, text: words.slice(a, b + 1).map((w) => w.w).join(" ") };
  });
}
