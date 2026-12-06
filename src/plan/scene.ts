// Rule-based scene planner: beats -> BeatPlan using the pack's layouts and parts.
// This is the deterministic fallback; Hermes' scene-director skill (Codex) produces richer plans in the same
// schema, and both go through the plan critic. Every text prop is taken from the beat's own words.
import type { Beat, BeatPlan, Job, WordTime } from "../../contracts/engine_v1/schema";
import type { Pack } from "../packs/types";
import { planBeats, type PlannedBeat } from "./beats";
import { bare } from "./words";

const STOP = new Set("a an the and or but is are was were be to of in on at for with it its this that you your we our i my me they them he she his her as by from so not no do does did can will just than then into out up about all".split(" "));
const ORDINALS = ["first", "second", "third", "next", "then", "finally", "lastly", "step"];
const NUMBER_WORDS = new Set(["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "hundred", "thousand", "million", "billion"]);

export const ICONS: Record<string, string> = {
  research: "Search", find: "Search", finds: "Search", idea: "Lightbulb", ideas: "Lightbulb", script: "PenLine", write: "PenLine", written: "PenLine",
  video: "Clapperboard", reel: "Film", build: "Hammer", built: "Hammer", scene: "Layers", approve: "CircleCheck", chat: "MessageCircle",
  post: "Send", posts: "Send", carousel: "GalleryHorizontal", team: "Users", day: "CalendarDays", brand: "Store", brands: "Store",
  problem: "TriangleExclamationPoint", stuck: "TriangleExclamationPoint", system: "Workflow", voice: "Mic", time: "Clock", effort: "Dumbbell", work: "Briefcase",
  money: "Wallet", growth: "TrendingUp", audience: "Users", camera: "Camera", edit: "Scissors", publish: "Send", schedule: "CalendarClock",
};

const hl = (words: WordTime[]): string | undefined => {
  const content = words.map((w) => w.w).filter((w) => !STOP.has(bare(w)) && bare(w).length > 3);
  if (!content.length) return undefined;
  // prefer the last strong word of the phrase (where emphasis usually lands), tie-break by length
  return content.reduce((best, w, i) => (bare(w).length + i * 0.6 >= bare(best).length + content.indexOf(best) * 0.6 ? w : best));
};

function splitList(words: WordTime[]): WordTime[][] | null {
  // "a reel, a carousel and a post" -> 3 items; needs >= 3 items to count as a list
  const items: WordTime[][] = [[]];
  for (const w of words) {
    const b = bare(w.w);
    if (b === "and" || b === "or") {
      items.push([]);
      continue;
    }
    items[items.length - 1].push(w);
    if (/,$/.test(w.w)) items.push([]);
  }
  const ART = ["a", "an", "the"];
  // keep what follows the last article ("becomes a reel" -> "reel"), without articles
  const clean = items
    .map((it) => {
      const lastArt = it.map((w) => ART.includes(bare(w.w))).lastIndexOf(true);
      return (lastArt >= 0 ? it.slice(lastArt + 1) : it).filter((w) => !ART.includes(bare(w.w)));
    })
    .filter((it) => it.length);
  return clean.length >= 3 && clean.every((it) => it.length <= 3) ? clean : null;
}

const strip = (w: string) => w.replace(/[.,!?;:]+$/u, "");

export function sceneForBeat(pb: PlannedBeat, words: WordTime[], pack: Pack, index: number, total: number): Beat {
  const bw = words.slice(pb.first, pb.last + 1);
  const rel = (t: number) => +(t - pb.from).toFixed(3);
  const text = bw.map((w) => w.w).join(" ");
  const highlight = hl(bw);
  const transitions = pack.motion.transitions;
  const transition_in = index === 0 ? "cut" : transitions[(index - 1) % transitions.length];
  const sfx: Beat["sfx"] = transition_in === "cut" ? [] : [{ cue: "whoosh", at: pb.from, gain_db: -20 }];
  const parts: Beat["parts"] = [];
  let layout = pack.layouts.includes("hero-top") ? "hero-top" : pack.layouts[0];

  const numIdx = bw.findIndex((w) => /\p{N}/u.test(w.w) || NUMBER_WORDS.has(bare(w.w)));
  const ordIdx = bw.findIndex((w) => ORDINALS.includes(bare(w.w)));
  const list = splitList(bw.slice(Math.max(0, bw.findIndex((w) => /,$/.test(w.w)) - 2)));

  if (index === 0 && pack.layouts.includes("hook-center")) {
    layout = "hook-center";
    const key = bw.map((w) => ICONS[bare(w.w)]).find(Boolean);
    if (key && pack.parts.includes("icon-cards")) parts.push({ part: "icon-cards", props: { items: [{ icon: key, at: rel(bw[0].s) }], variant: "badge" } });
  } else if (list && pack.parts.includes("checklist")) {
    layout = pack.layouts.includes("list-top") ? "list-top" : layout;
    parts.push({ part: "checklist", props: { items: list.map((it) => ({ label: it.map((w) => strip(w.w)).join(" "), at: rel(it[0].s) })) } });
    sfx.push(...list.map((it) => ({ cue: "pop", at: it[0].s, gain_db: -22 })));
  } else if (numIdx >= 0 && pack.parts.includes("stat")) {
    const n = bw[numIdx];
    // label = the noun phrase right after the number, up to a clause boundary ("three ideas that ..." -> "ideas",
    // "five posts a day, ..." -> "posts a day"); at most 3 words, never ending on a function word
    const CLAUSE = new Set(["that", "which", "who", "and", "but", "or", "because", "so", "to", "is", "are", "was", "were"]);
    const phrase: string[] = [];
    for (const w of bw.slice(numIdx + 1)) {
      if (CLAUSE.has(bare(w.w)) || phrase.length >= 3) break;
      phrase.push(strip(w.w));
      if (/[.,!?;:]$/.test(w.w)) break;
    }
    while (phrase.length && STOP.has(bare(phrase[phrase.length - 1]))) phrase.pop();
    const label = phrase.join(" ");
    parts.push({ part: "stat", props: { value: strip(n.w), label, at: rel(n.s) } });
    sfx.push({ cue: "tick", at: n.s, gain_db: -20 });
  } else if (ordIdx >= 0 && pack.parts.includes("steps")) {
    const rest = bw.slice(ordIdx + 1).filter((w) => !STOP.has(bare(w.w)));
    const keyword = rest.find((w) => ICONS[bare(w.w)]) ?? rest[0];
    parts.push({ part: "steps", props: { chip: strip(bw[ordIdx].w), label: keyword ? strip(keyword.w) : "", icon: keyword ? ICONS[bare(keyword.w)] ?? "Sparkles" : "Sparkles", at: rel(bw[ordIdx].s) } });
  } else {
    const keys = bw.map((w) => ({ icon: ICONS[bare(w.w)], at: rel(w.s) })).filter((k) => k.icon);
    const uniq = keys.filter((k, i) => keys.findIndex((x) => x.icon === k.icon) === i).slice(0, 3);
    if (uniq.length && pack.parts.includes("icon-cards")) parts.push({ part: "icon-cards", props: { items: uniq } });
    else if (pack.parts.includes("phone")) parts.push({ part: "phone", props: { at: rel(bw[0].s) } });
  }

  return {
    id: pb.id,
    from: pb.from,
    to: pb.to,
    words: text,
    layout,
    parts,
    headline: { text, highlight: highlight ? strip(highlight) : undefined },
    camera: pack.motion.cameraPush > 0 ? { move: "push-in" } : undefined,
    transition_in,
    sfx,
    images: [],
    notes: index === total - 1 ? ["last-beat"] : [],
  };
}

export function planScenes(job: Job, pack: Pack): BeatPlan {
  const beats = planBeats(job.word_times, { duration: job.duration_s });
  return {
    contract: "engine_v1",
    job_id: job.job_id,
    style_pack: pack.id,
    pack_version: pack.version,
    canvas: job.canvas,
    beats: beats.map((b, i) => sceneForBeat(b, job.word_times, pack, i, beats.length)),
  };
}
