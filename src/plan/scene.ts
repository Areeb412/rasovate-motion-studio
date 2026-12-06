// Rule-based scene planner: beats -> BeatPlan using the pack's layouts and parts.
// This is the deterministic fallback; Hermes' scene-director skill (Codex) produces richer plans in the same
// schema, and both go through the plan critic. Every text prop is taken from the beat's own words.
import type { Beat, BeatPlan, Job, WordTime } from "../../contracts/engine_v1/schema";
import type { Pack } from "../packs/types";
import { planBeats, type PlannedBeat } from "./beats";
import { bare } from "./words";

const STOP = new Set("a an the and or but is are was were be to of in on at for with it its this that you your we our i my me they them he she his her as by from so not no do does did can will just than then into out up about all".split(" "));
const VISUAL_STOP = new Set([
  ...STOP,
  "most", "small", "every", "still", "feel", "here", "how", "ours", "works", "already", "worked", "without", "becomes", "itself", "first", "second", "third", "next", "finally", "lastly",
  "jo", "aapka", "poora", "hai", "hain", "aur", "ka", "ki", "ke", "mein", "se", "saath", "kaam", "karte", "karna", "hota", "chalate", "bhejta", "dhoondta", "roz",
]);
const ORDINALS = ["first", "second", "third", "next", "then", "finally", "lastly", "step"];
const NUMBER_WORDS = new Set(["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "hundred", "thousand", "million", "billion"]);

export const ICONS: Record<string, string> = {
  research: "Search", find: "Search", finds: "Search", idea: "Lightbulb", ideas: "Lightbulb", script: "PenLine", write: "PenLine", written: "PenLine",
  video: "Clapperboard", reel: "Film", build: "Hammer", built: "Hammer", scene: "Layers", approve: "CircleCheck", chat: "MessageCircle",
  post: "Send", posts: "Send", carousel: "GalleryHorizontal", team: "Users", day: "CalendarDays", brand: "Store", brands: "Store",
  problem: "TriangleExclamationPoint", stuck: "TriangleExclamationPoint", system: "Workflow", voice: "Mic", time: "Clock", effort: "Dumbbell", work: "Briefcase",
  money: "Wallet", growth: "TrendingUp", audience: "Users", camera: "Camera", edit: "Scissors", publish: "Send", schedule: "CalendarClock",
  agent: "Bot", agents: "Bot", ai: "Cpu", automate: "Workflow", automation: "Workflow", content: "Layers", kaam: "Briefcase", speed: "Zap", fast: "Zap",
  data: "Database", code: "Terminal", client: "Users", clients: "Users", revenue: "TrendingUp", hook: "Sparkles", design: "Palette",
};

const hl = (words: WordTime[]): string | undefined => {
  const content = words.map((w) => w.w).filter((w) => !VISUAL_STOP.has(bare(w)) && bare(w).length > 3);
  if (!content.length) return words.map((w) => w.w).find((w) => !STOP.has(bare(w)) && bare(w).length > 3);
  // prefer the last strong content noun/verb (never Hinglish auxiliaries like karte/hain), tie-break by length
  return content.reduce((best, w, i) => (bare(w).length + i * 0.6 >= bare(best).length + content.indexOf(best) * 0.6 ? w : best));
};

function splitList(words: WordTime[]): WordTime[][] | null {
  // Strip leading discourse ordinals ("Next, script, design aur video" -> skip "Next,")
  let start = 0;
  while (start < words.length && ORDINALS.includes(bare(words[start].w))) start++;
  const items: WordTime[][] = [[]];
  for (const w of words.slice(start)) {
    const b = bare(w.w);
    if (b === "and" || b === "or" || b === "aur") {
      items.push([]);
      continue;
    }
    items[items.length - 1].push(w);
    if (/,$/.test(w.w)) items.push([]);
  }
  const ART = ["a", "an", "the"];
  // keep what follows the last article ("becomes a reel" -> "reel"), without articles
  const clean = items
    .map((it, idx) => {
      const lastArt = it.map((w) => ART.includes(bare(w.w))).lastIndexOf(true);
      const trimmed = (lastArt >= 0 ? it.slice(lastArt + 1) : it).filter((w) => !ART.includes(bare(w.w)));
      // In SOV sentences (e.g. Hinglish "... aur video agents saath kaam karte hain"), strip trailing auxiliary/stop verbs from the final list item
      if (idx === items.length - 1) {
        while (trimmed.length > 1 && VISUAL_STOP.has(bare(trimmed[trimmed.length - 1].w))) trimmed.pop();
      }
      return trimmed;
    })
    .filter((it) => it.length);
  return clean.length >= 3 && clean.every((it) => it.length <= 3) ? clean : null;
}

const strip = (w: string) => w.replace(/[.,!?;:]+$/u, "");

/** Detect a negation/contrast beat ("The problem is not effort, it is the system.") -> negated vs affirmed terms. */
function extractContrast(bw: WordTime[]): { topic?: WordTime; negated: WordTime; affirmed: WordTime } | null {
  const notIdx = bw.findIndex((w) => ["not", "never", "no"].includes(bare(w.w)));
  if (notIdx < 0) return null;
  const neg = bw.slice(notIdx + 1).find((w) => !STOP.has(bare(w.w)) && bare(w.w).length > 2);
  if (!neg) return null;
  const negPos = bw.indexOf(neg);
  const after = bw.slice(negPos + 1).filter((w) => !STOP.has(bare(w.w)) && bare(w.w).length > 2);
  const aff = after[after.length - 1];
  if (!aff || bare(aff.w) === bare(neg.w)) return null;
  const topic = bw.slice(0, notIdx).find((w) => !STOP.has(bare(w.w)) && bare(w.w).length > 2);
  return { topic, negated: neg, affirmed: aff };
}

/** Group a beat into 2-3 short, semantically meaningful grounded phrases instead of disconnected single words. */
function extractPhrases(bw: WordTime[]): { label: string; at: number; icon: string }[] {
  const chunks: WordTime[][] = [[]];
  for (const w of bw) {
    const b = bare(w.w);
    if (["and", "but", "or", "aur"].includes(b)) {
      chunks.push([]);
      continue;
    }
    chunks[chunks.length - 1].push(w);
    if (/[,;]$/.test(w.w)) chunks.push([]);
  }
  const phrases: { label: string; at: number; icon: string }[] = [];
  for (const c of chunks) {
    const meaningful = c.filter((w) => !STOP.has(bare(w.w)) && !["most", "here", "how", "ours", "feel"].includes(bare(w.w)));
    if (!meaningful.length) continue;
    if (meaningful.length >= 4 && chunks.length <= 2) {
      const mid = Math.ceil(meaningful.length / 2);
      for (const slice of [meaningful.slice(0, mid), meaningful.slice(mid)]) {
        const picked = slice.slice(-2);
        const icon = picked.map((w) => ICONS[bare(w.w)]).find(Boolean) ?? "Sparkles";
        phrases.push({ label: picked.map((w) => strip(w.w)).join(" "), at: picked[0].s, icon });
      }
    } else {
      const picked = meaningful.slice(-2);
      const icon = picked.map((w) => ICONS[bare(w.w)]).find(Boolean) ?? "Sparkles";
      phrases.push({ label: picked.map((w) => strip(w.w)).join(" "), at: picked[0].s, icon });
    }
  }
  return phrases.slice(0, 3);
}

export function sceneForBeat(pb: PlannedBeat, words: WordTime[], pack: Pack, index: number, total: number): Beat {
  const bw = words.slice(pb.first, pb.last + 1);
  const rel = (t: number) => +(t - pb.from).toFixed(3);
  const text = bw.map((w) => w.w).join(" ");
  let highlight = hl(bw);
  const transitions = pack.motion.transitions;
  const transition_in = index === 0 ? "cut" : transitions[(index - 1) % transitions.length];
  const sfx: Beat["sfx"] = transition_in === "cut" ? [] : [{ cue: "whoosh", at: pb.from, gain_db: -20 }];
  const parts: Beat["parts"] = [];
  let layout = pack.layouts.includes("hero-top") ? "hero-top" : pack.layouts[0];

  const numIdx = bw.findIndex((w) => /\p{N}/u.test(w.w) || NUMBER_WORDS.has(bare(w.w)));
  const ordIdx = bw.findIndex((w) => ORDINALS.includes(bare(w.w)));
  const list = splitList(bw.slice(Math.max(0, bw.findIndex((w) => /,$/.test(w.w)) - 2)));
  const contrast = extractContrast(bw);
  const phrases = extractPhrases(bw);

  // Prefer semantically rich keywords (avoiding filler adjectives/ordinals/Hinglish auxiliaries) and deduplicate
  const rawKeywords = bw.filter((w) => !VISUAL_STOP.has(bare(w.w)) && (bare(w.w).length > 2 || bare(w.w) === "ai"));
  const contentWords = rawKeywords.filter((w, i) => rawKeywords.findIndex((x) => bare(x.w) === bare(w.w)) === i);
  const fallbackWords = contentWords.length >= 2 ? contentWords : bw.filter((w) => !STOP.has(bare(w.w)) && bare(w.w).length > 2);

  if (index === 0 && pack.layouts.includes("hook-center")) {
    layout = "hook-center";
    const key = bw.map((w) => ICONS[bare(w.w)]).find(Boolean);
    if (pack.id === "neon-node-graph" && pack.parts.includes("node-graph") && contentWords.length >= 3) {
      // Combine compound subject ("6 AI agents") into a single coherent hub so satellite nodes are genuine sibling capabilities
      const leadNum = bw[0] && /^\p{N}+$/u.test(bw[0].w) ? `${bw[0].w} ` : "";
      const compoundSubject = contentWords.length >= 4 && bare(contentWords[0].w) === "ai" && /^agents?$/i.test(bare(contentWords[1].w));
      const hubLabel = compoundSubject ? `${leadNum}${strip(contentWords[0].w)} ${strip(contentWords[1].w)}` : `${leadNum}${strip(contentWords[0].w)}`;
      const hubIcon = compoundSubject ? ICONS[bare(contentWords[1].w)] ?? "Bot" : ICONS[bare(contentWords[0].w)] ?? "Cpu";
      const satWords = compoundSubject ? contentWords.slice(2, 6) : contentWords.slice(1, 5);
      if (compoundSubject) highlight = strip(contentWords[1].w);
      parts.push({
        part: "node-graph",
        props: {
          hub: { label: hubLabel, icon: hubIcon, at: rel(bw[0].s) },
          nodes: satWords.map((w) => ({ label: strip(w.w), icon: ICONS[bare(w.w)] ?? "Sparkles", at: rel(w.s) })),
        },
      });
    } else if (pack.id === "neon-glow" && pack.parts.includes("notification") && phrases.length >= 2) {
      parts.push({
        part: "notification",
        props: {
          numbered: true,
          items: phrases.map((ph) => ({ title: ph.label, icon: ph.icon, status: "neutral", at: rel(ph.at) })),
        },
      });
    } else if (pack.parts.includes("flat-scene") && phrases.length >= 1) {
      parts.push({
        part: "flat-scene",
        props: { label: phrases[phrases.length - 1].label, sub: phrases[0]?.label !== phrases[phrases.length - 1].label ? phrases[0].label : undefined, at: rel(bw[0].s) },
      });
    } else if (pack.id === "minimalistic" && pack.parts.includes("isotype-grid") && phrases.length >= 1) {
      const lower = text.toLowerCase();
      const hiCount = /\b(most|majority|almost all)\b/.test(lower) ? 12 : /\bhalf\b/.test(lower) ? 8 : 5;
      parts.push({
        part: "isotype-grid",
        props: { label: phrases[0].label, highlightCount: hiCount, total: 15, icon: "Store", at: rel(bw[0].s) },
      });
    } else if (pack.id === "editorial-swiss" && pack.parts.includes("metric-grid") && phrases.length >= 2) {
      parts.push({
        part: "metric-grid",
        props: { tiles: phrases.map((ph) => ({ label: ph.label, icon: ph.icon, at: rel(ph.at) })) },
      });
    } else if (pack.id === "paper-collage" && pack.parts.includes("notification") && phrases.length >= 2) {
      parts.push({
        part: "notification",
        props: { items: phrases.map((ph) => ({ title: ph.label, icon: ph.icon, status: "neutral", at: rel(ph.at) })) },
      });
    } else if (pack.id === "bouncy" && pack.parts.includes("flow") && phrases.length >= 2) {
      parts.push({ part: "flow", props: { nodes: phrases.map((ph) => ({ label: ph.label, at: rel(ph.at) })) } });
    } else if (pack.family === "3d" && pack.parts.includes("metric-grid") && phrases.length >= 2) {
      parts.push({
        part: "metric-grid",
        props: { tiles: phrases.map((ph) => ({ label: ph.label, icon: ph.icon, at: rel(ph.at) })) },
      });
    } else if (pack.family === "tech" && pack.parts.includes("terminal") && phrases.length >= 2) {
      parts.push({
        part: "terminal",
        props: { lines: phrases.map((ph, k) => ({ text: ph.label, kind: k === 0 ? "cmd" : k === phrases.length - 1 ? "alert" : "info", at: rel(ph.at) })) },
      });
    } else if (pack.family === "kinetic" && pack.parts.includes("badge-stamp") && highlight) {
      parts.push({ part: "badge-stamp", props: { label: strip(highlight), sub: phrases[0]?.label, icon: key ?? "Zap", at: rel(bw[0].s) } });
    } else if (pack.family === "blueprint" && pack.parts.includes("flow") && phrases.length >= 2) {
      parts.push({ part: "flow", props: { nodes: phrases.map((ph) => ({ label: ph.label, at: rel(ph.at) })) } });
    } else if (key && pack.parts.includes("icon-cards")) {
      parts.push({ part: "icon-cards", props: { items: [{ icon: key, at: rel(bw[0].s) }], variant: "badge" } });
    }
  } else if (contrast && pack.id !== "core-flat") {
    // Explicit semantic contrast beat ("The problem is not effort, it is the system."): negated=warn (✗), affirmed=ok (✓)
    const rows = [
      ...(contrast.topic ? [{ label: strip(contrast.topic.w), icon: ICONS[bare(contrast.topic.w)] ?? "TriangleExclamationPoint", status: "neutral" as const, at: rel(contrast.topic.s) }] : []),
      { label: strip(contrast.negated.w), icon: "X", status: "warn" as const, at: rel(contrast.negated.s) },
      { label: strip(contrast.affirmed.w), icon: "CircleCheck", status: "ok" as const, at: rel(contrast.affirmed.s) },
    ];
    if (pack.family === "tech" && pack.parts.includes("terminal")) {
      parts.push({
        part: "terminal",
        props: {
          lines: [
            ...(contrast.topic ? [{ text: strip(contrast.topic.w), kind: "cmd" as const, at: rel(contrast.topic.s) }] : []),
            { text: strip(contrast.negated.w), kind: "warn" as const, at: rel(contrast.negated.s) },
            { text: strip(contrast.affirmed.w), kind: "ok" as const, at: rel(contrast.affirmed.s) },
          ],
        },
      });
    } else if (pack.id === "neon-glow" && pack.parts.includes("notification")) {
      parts.push({
        part: "notification",
        props: {
          numbered: true,
          items: rows.map((r) => ({ title: r.label, icon: r.icon, status: r.status, at: r.at })),
        },
      });
    } else if (pack.parts.includes("compare-split")) {
      parts.push({
        part: "compare-split",
        props: { left: strip(contrast.negated.w), right: strip(contrast.affirmed.w), at: rel(contrast.negated.s) },
      });
    } else if (pack.parts.includes("notification")) {
      parts.push({
        part: "notification",
        props: { items: rows.map((r) => ({ title: r.label, icon: r.icon, status: r.status, at: r.at })) },
      });
    } else if (pack.parts.includes("checklist")) {
      parts.push({ part: "checklist", props: { items: [{ label: strip(contrast.affirmed.w), at: rel(contrast.affirmed.s) }] } });
    }
  } else if (list && pack.parts.includes("checklist")) {
    layout = pack.layouts.includes("list-top") ? "list-top" : layout;
    if (pack.id === "neon-node-graph" && pack.parts.includes("node-graph")) {
      const hubWord = contentWords.find((w) => !list.some((it) => bare(it[0].w) === bare(w.w))) ?? bw.find((w) => !ORDINALS.includes(bare(w.w)) && !STOP.has(bare(w.w))) ?? bw[0];
      const satNodes = list
        .map((it) => {
          const wordsNoHub = it.length > 1 && bare(it[it.length - 1].w) === bare(hubWord.w) ? it.slice(0, -1) : it;
          return { label: wordsNoHub.map((w) => strip(w.w)).join(" "), icon: ICONS[bare(wordsNoHub[0].w)] ?? "Sparkles", at: rel(wordsNoHub[0].s) };
        })
        .filter((n) => bare(n.label) !== bare(hubWord.w));
      parts.push({
        part: "node-graph",
        props: {
          layout: "linear",
          hub: { label: strip(hubWord.w), icon: ICONS[bare(hubWord.w)] ?? "Workflow", at: rel(bw[0].s) },
          nodes: satNodes.length ? satNodes : list.map((it) => ({ label: it.map((w) => strip(w.w)).join(" "), icon: ICONS[bare(it[0].w)] ?? "Sparkles", at: rel(it[0].s) })),
        },
      });
    } else if (pack.family === "blueprint" && pack.parts.includes("flow")) {
      parts.push({ part: "flow", props: { nodes: list.map((it) => ({ label: it.map((w) => strip(w.w)).join(" "), at: rel(it[0].s) })) } });
    } else if (pack.family === "editorial" && pack.parts.includes("bar-chart")) {
      parts.push({ part: "bar-chart", props: { bars: list.map((it, k) => ({ label: it.map((w) => strip(w.w)).join(" "), value: 100 - k * 20, at: rel(it[0].s) })) } });
    } else {
      parts.push({ part: "checklist", props: { items: list.map((it) => ({ label: it.map((w) => strip(w.w)).join(" "), at: rel(it[0].s) })) } });
    }
    sfx.push(...list.map((it) => ({ cue: "pop", at: it[0].s, gain_db: -22 })));
  } else if (numIdx >= 0 && pack.parts.includes("stat")) {
    const n = bw[numIdx];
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
    const keys = bw.map((w) => ({ icon: ICONS[bare(w.w)], at: rel(w.s), word: strip(w.w) })).filter((k) => k.icon);
    const uniq = keys.filter((k, i) => keys.findIndex((x) => x.icon === k.icon) === i).slice(0, 3);
    if (pack.id === "neon-node-graph" && pack.parts.includes("node-graph") && contentWords.length >= 3) {
      parts.push({
        part: "node-graph",
        props: {
          layout: "linear",
          hub: { label: strip(contentWords[0].w), icon: ICONS[bare(contentWords[0].w)] ?? "Cpu", at: rel(bw[0].s) },
          nodes: contentWords.slice(1, 4).map((w) => ({ label: strip(w.w), icon: ICONS[bare(w.w)] ?? "Sparkles", at: rel(w.s) })),
        },
      });
    } else if (pack.family === "tech" && pack.parts.includes("terminal") && fallbackWords.length >= 2) {
      parts.push({ part: "terminal", props: { lines: fallbackWords.slice(0, 3).map((w, k) => ({ text: strip(w.w), kind: k === 0 ? "cmd" : "ok", at: rel(w.s) })) } });
    } else if (pack.family === "3d" && pack.parts.includes("browser") && uniq.length >= 2) {
      parts.push({ part: "browser", props: { rows: uniq.map((u) => ({ label: u.word, icon: u.icon, at: u.at })), at: rel(bw[0].s) } });
    } else if (pack.family === "paper" && pack.parts.includes("notification") && uniq.length >= 2) {
      parts.push({ part: "notification", props: { items: uniq.map((u) => ({ title: u.word, icon: u.icon, at: u.at })) } });
    } else if (uniq.length && pack.parts.includes("icon-cards")) {
      parts.push({ part: "icon-cards", props: { items: uniq.map(({ icon, at }) => ({ icon, at })) } });
    } else if (pack.parts.includes("phone")) {
      parts.push({ part: "phone", props: { at: rel(bw[0].s) } });
    }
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
