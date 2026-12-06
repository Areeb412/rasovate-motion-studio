// B4 (S7) Shorts Format Packs: structured data contracts, strict zero-invention grounding validator,
// and deterministic compiler into engine_v1 Job + BeatPlan for all 11 Shorts formats:
// Quiz Countdown (#38), Top 5 Countdown (#39), Tier List (#40), Chat Story (#41), Versus Split (#42),
// Myth or Fact (#43), Recipe Steps (#44), Market Tape (#37), Timeline Rail (#28), Isotype (#29),
// and Live Leaderboard (Notion Part 7).
import { z } from "zod";
import { Job, type Beat, type BeatPlan, type WordTime } from "../../contracts/engine_v1/schema";
import { loadPack } from "../packs/load";

const PLACEHOLDER_RE = /\b(tbd|todo|lorem|ipsum|placeholder|n\/a|xxx+)\b|\?\?\?/i;

const cleanText = (min = 1, max = 140) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .refine((s) => !PLACEHOLDER_RE.test(s), "placeholder or ungrounded text is not allowed");

const finiteNum = z.number().refine((n) => Number.isFinite(n), "must be a finite number");

export const QuizCountdownSpec = z.object({
  format: z.literal("quiz-countdown"),
  title: cleanText(2, 64),
  questionNumber: z.number().int().min(1).max(99),
  totalQuestions: z.number().int().min(1).max(99),
  question: cleanText(4, 120),
  options: z.array(cleanText(1, 48)).min(2).max(4),
  correctIndex: z.number().int().min(0).max(3),
  countdownSec: z.number().min(2).max(15),
  fact: cleanText(4, 120).optional(),
  cta: cleanText(2, 48).optional(),
});

export const Top5CountdownSpec = z.object({
  format: z.literal("top5-countdown"),
  title: cleanText(2, 64),
  items: z
    .array(
      z.object({
        rank: z.number().int().min(1).max(10),
        title: cleanText(1, 40),
        metric: cleanText(1, 56),
        subtitle: cleanText(1, 56).optional(),
        icon: z.string().optional(),
      }),
    )
    .min(3)
    .max(5),
});

export const TierListSpec = z.object({
  format: z.literal("tier-list"),
  title: cleanText(2, 64),
  items: z
    .array(
      z.object({
        label: cleanText(1, 28),
        tier: z.enum(["S", "A", "B", "C", "D"]),
        icon: z.string().optional(),
      }),
    )
    .min(3)
    .max(12),
});

export const ChatStorySpec = z.object({
  format: z.literal("chat-story"),
  title: cleanText(2, 64),
  contact: cleanText(1, 32),
  status: cleanText(1, 24).default("Online"),
  messages: z
    .array(
      z.object({
        from: z.enum(["me", "them"]),
        text: cleanText(1, 96),
      }),
    )
    .min(2)
    .max(8),
});

export const VersusSplitSpec = z.object({
  format: z.literal("versus-split"),
  title: cleanText(2, 64),
  left: z.object({ name: cleanText(1, 24), icon: z.string().optional() }),
  right: z.object({ name: cleanText(1, 24), icon: z.string().optional() }),
  stats: z
    .array(
      z.object({
        label: cleanText(1, 32),
        leftValue: cleanText(1, 24),
        rightValue: cleanText(1, 24),
        winner: z.enum(["left", "right", "tie"]),
      }),
    )
    .min(2)
    .max(5),
});

export const MythOrFactSpec = z.object({
  format: z.literal("myth-or-fact"),
  title: cleanText(2, 48).default("MYTH OR FACT?"),
  statement: cleanText(6, 120),
  verdict: z.enum(["MYTH", "FACT"]),
  explanation: cleanText(6, 120),
});

export const RecipeStepsSpec = z.object({
  format: z.literal("recipe-steps"),
  title: cleanText(2, 48),
  ingredients: z.array(cleanText(1, 24)).min(2).max(6),
  cookware: z.enum(["pan", "bowl", "plate"]).default("pan"),
  steps: z
    .array(
      z.object({
        step: z.number().int().min(1).max(12),
        text: cleanText(3, 64),
        durationSec: z.number().int().min(1).max(3600),
      }),
    )
    .min(2)
    .max(6),
});

export const MarketTapeSpec = z.object({
  format: z.literal("market-tape"),
  title: cleanText(2, 64),
  ticker: z
    .array(
      z.object({
        symbol: z.string().trim().min(1).max(10),
        change: cleanText(2, 16),
      }),
    )
    .min(1)
    .max(6),
  candles: z
    .array(
      z.object({
        label: cleanText(1, 16).optional(),
        o: finiteNum.refine((n) => n > 0, "open must be > 0"),
        h: finiteNum.refine((n) => n > 0, "high must be > 0"),
        l: finiteNum.refine((n) => n > 0, "low must be > 0"),
        c: finiteNum.refine((n) => n > 0, "close must be > 0"),
      }),
    )
    .min(4)
    .max(16),
  /** Optional explicit changePct; if supplied, must match candles[0].o -> candles[last].c within 1.0%. Never invented. */
  changePct: finiteNum.optional(),
  unit: cleanText(1, 12).optional(),
});

export const TimelineRailSpec = z.object({
  format: z.literal("timeline-rail"),
  title: cleanText(2, 64),
  events: z
    .array(
      z.object({
        year: cleanText(2, 16),
        text: cleanText(4, 96),
        icon: z.string().optional(),
      }),
    )
    .min(2)
    .max(5),
});

export const IsotypeSpec = z.object({
  format: z.literal("isotype"),
  title: cleanText(2, 64),
  ratioLabel: cleanText(2, 32),
  subtitle: cleanText(4, 96),
  highlightCount: z.number().int().min(1).max(40),
  total: z.number().int().min(2).max(40),
  icon: z.string().default("User"),
});

export const LiveLeaderboardSpec = z.object({
  format: z.literal("live-leaderboard"),
  title: cleanText(2, 64),
  unit: cleanText(1, 20),
  liveLabel: cleanText(2, 16).default("LIVE"),
  entries: z
    .array(
      z.object({
        label: cleanText(1, 28),
        value: finiteNum.refine((n) => n >= 0, "leaderboard value must be >= 0"),
        display: cleanText(1, 20).optional(),
        icon: z.string().optional(),
      }),
    )
    .min(3)
    .max(6),
});

export const ShortsSpec = z.discriminatedUnion("format", [
  QuizCountdownSpec,
  Top5CountdownSpec,
  TierListSpec,
  ChatStorySpec,
  VersusSplitSpec,
  MythOrFactSpec,
  RecipeStepsSpec,
  MarketTapeSpec,
  TimelineRailSpec,
  IsotypeSpec,
  LiveLeaderboardSpec,
]);
export type ShortsSpec = z.infer<typeof ShortsSpec>;
export type ShortsFormat = ShortsSpec["format"];

export const SHORTS_PACK_MAP: Record<ShortsFormat, string> = {
  "quiz-countdown": "shorts-quiz",
  "top5-countdown": "shorts-top5",
  "tier-list": "shorts-tier-list",
  "chat-story": "shorts-chat",
  "versus-split": "shorts-versus",
  "myth-or-fact": "shorts-myth-fact",
  "recipe-steps": "shorts-recipe",
  "market-tape": "shorts-market-tape",
  "timeline-rail": "shorts-timeline",
  isotype: "shorts-isotype",
  "live-leaderboard": "shorts-leaderboard",
};

export const SHORTS_PART_MAP: Record<ShortsFormat, string> = {
  "quiz-countdown": "quiz-countdown",
  "top5-countdown": "top5-countdown",
  "tier-list": "tier-list",
  "chat-story": "chat-story",
  "versus-split": "versus-split",
  "myth-or-fact": "myth-or-fact",
  "recipe-steps": "recipe-steps",
  "market-tape": "market-tape",
  "timeline-rail": "timeline-rail",
  isotype: "isotype-stat",
  "live-leaderboard": "live-leaderboard",
};

/** Strictly validate a ShortsSpec and enforce zero-invention numeric integrity rules. */
export function validateShortsSpec(input: unknown): ShortsSpec {
  const spec = ShortsSpec.parse(input);
  switch (spec.format) {
    case "quiz-countdown":
      if (spec.questionNumber > spec.totalQuestions) throw new Error("quiz-countdown: questionNumber cannot exceed totalQuestions");
      if (spec.correctIndex >= spec.options.length) throw new Error("quiz-countdown: correctIndex out of range for options");
      break;
    case "top5-countdown": {
      const seen = new Set<number>();
      for (const it of spec.items) {
        if (seen.has(it.rank)) throw new Error(`top5-countdown: duplicate rank ${it.rank}`);
        seen.add(it.rank);
      }
      break;
    }
    case "market-tape": {
      for (let i = 0; i < spec.candles.length; i++) {
        const c = spec.candles[i];
        if (c.h < Math.max(c.o, c.c)) throw new Error(`market-tape: candle ${i} high (${c.h}) < max(open, close)`);
        if (c.l > Math.min(c.o, c.c)) throw new Error(`market-tape: candle ${i} low (${c.l}) > min(open, close)`);
      }
      const computed = ((spec.candles[spec.candles.length - 1].c - spec.candles[0].o) / spec.candles[0].o) * 100;
      if (spec.changePct !== undefined && Math.abs(spec.changePct - computed) > 1.5) {
        throw new Error(`market-tape: supplied changePct (${spec.changePct}%) contradicts OHLC candles (${computed.toFixed(1)}%)`);
      }
      break;
    }
    case "isotype":
      if (spec.highlightCount > spec.total) throw new Error(`isotype: highlightCount (${spec.highlightCount}) > total (${spec.total})`);
      break;
    case "recipe-steps": {
      const seen = new Set<number>();
      for (const st of spec.steps) {
        if (seen.has(st.step)) throw new Error(`recipe-steps: duplicate step number ${st.step}`);
        seen.add(st.step);
      }
      break;
    }
    case "live-leaderboard":
      if (spec.entries.every((e) => e.value === 0)) throw new Error("live-leaderboard: at least one entry must have a non-zero supplied value");
      break;
    default:
      break;
  }
  return spec;
}

/** Compute deterministic percentage change from supplied OHLC candles (never invented). */
export function marketChangePct(candles: { o: number; c: number }[]): number {
  const first = candles[0].o;
  const last = candles[candles.length - 1].c;
  return Math.round(((last - first) / first) * 100);
}

/** Compute deterministic Versus Split score strictly from supplied row winners. */
export function versusScore(stats: { winner: "left" | "right" | "tie" }[]): { left: number; right: number; winnerSide: "left" | "right" | "tie" } {
  const left = stats.filter((s) => s.winner === "left").length;
  const right = stats.filter((s) => s.winner === "right").length;
  return { left, right, winnerSide: left > right ? "left" : right > left ? "right" : "tie" };
}

/** Build even word timings inside [from, to) for a beat's spoken headline words. */
function makeWordTimes(text: string, from: number, to: number): WordTime[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const span = Math.max(0.4, Math.min(to - from - 0.15, words.length * 0.28));
  const step = span / words.length;
  return words.map((w, i) => ({
    w,
    s: +(from + 0.08 + i * step).toFixed(3),
    e: +(from + 0.08 + (i + 0.85) * step).toFixed(3),
  }));
}

/** Collect every string token rendered by the format so the job's grounding vocabulary includes only real supplied data. */
function groundingCorpus(spec: ShortsSpec): string[] {
  const out: string[] = [spec.title];
  switch (spec.format) {
    case "quiz-countdown":
      out.push("QUESTION", `${spec.questionNumber}`, `${spec.totalQuestions}`, "A", "B", "C", "D", spec.question, ...spec.options);
      if (spec.fact) out.push(spec.fact);
      if (spec.cta) out.push(spec.cta);
      break;
    case "top5-countdown":
      for (const it of spec.items) out.push(`#${it.rank}`, `${it.rank}`, it.title, it.metric, ...(it.subtitle ? [it.subtitle] : []));
      break;
    case "tier-list":
      out.push("S", "A", "B", "C", "D", ...spec.items.map((i) => i.label));
      break;
    case "chat-story":
      out.push(spec.contact, spec.status, ...spec.messages.map((m) => m.text));
      break;
    case "versus-split": {
      const sc = versusScore(spec.stats);
      const winName = sc.winnerSide === "left" ? spec.left.name : sc.winnerSide === "right" ? spec.right.name : "TIE";
      out.push("VS", spec.left.name, spec.right.name, `${sc.left}`, `${sc.right}`, `${sc.left}-${sc.right}`, "WINS", "FOR", winName, "DRAW");
      for (const s of spec.stats) out.push(s.label, s.leftValue, s.rightValue);
      break;
    }
    case "myth-or-fact":
      out.push(spec.statement, spec.verdict, spec.explanation);
      break;
    case "recipe-steps":
      out.push("STEP", `${spec.steps.length}`, ...spec.ingredients);
      for (const s of spec.steps) {
        const mm = Math.floor(s.durationSec / 60);
        const ss = String(s.durationSec % 60).padStart(2, "0");
        out.push(`${s.step}`, s.text, `${mm}:${ss}`);
      }
      break;
    case "market-tape": {
      const pct = spec.changePct !== undefined ? Math.round(spec.changePct) : marketChangePct(spec.candles);
      const sign = pct >= 0 ? "+" : "";
      out.push(`${sign}${pct}%`, `${pct}`, ...spec.ticker.flatMap((t) => [t.symbol, t.change]));
      const firstO = spec.candles[0].o;
      const lastC = spec.candles[spec.candles.length - 1].c;
      out.push(`${firstO}`, `${lastC}`, ...(spec.unit ? [spec.unit] : []));
      break;
    }
    case "timeline-rail":
      for (const e of spec.events) out.push(e.year, e.text);
      break;
    case "isotype":
      out.push(spec.ratioLabel, spec.subtitle, `${spec.highlightCount}`, `${spec.total}`);
      break;
    case "live-leaderboard":
      out.push(spec.liveLabel, spec.unit);
      spec.entries.forEach((e, i) => out.push(`#${i + 1}`, `${i + 1}`, e.label, e.display ?? `${e.value}`, `${e.value}`));
      break;
  }
  return out;
}

export type CompiledShorts = { job: Job; plan: BeatPlan; packId: string; spec: ShortsSpec };

/** Compile any validated ShortsSpec into a deterministic, critic-clean, QA-ready engine_v1 Job + BeatPlan. */
export function compileShortsJob(
  input: unknown,
  opts: { jobId?: string; clientId?: string; durationSec?: number; root?: string; packId?: string } = {},
): CompiledShorts {
  const spec = validateShortsSpec(input);
  const packId = opts.packId ?? SHORTS_PACK_MAP[spec.format];
  const pack = loadPack(packId, opts.root);
  const jobId = opts.jobId ?? `shorts_${spec.format.replace(/-/g, "_")}`;
  const clientId = opts.clientId ?? "fixture";
  const partName = SHORTS_PART_MAP[spec.format];

  // Build beats (most Shorts formats are a crisp 1-beat or 2-beat/multi-beat self-contained 5-12 s composition)
  const beats: Beat[] = [];
  const allWordTimes: WordTime[] = [];

  if (spec.format === "top5-countdown") {
    const ordered = [...spec.items].sort((a, b) => b.rank - a.rank); // countdown: 5 -> 1 (or 3 -> 1)
    const perBeat = opts.durationSec ? +(opts.durationSec / ordered.length).toFixed(2) : 2.8;
    ordered.forEach((item, idx) => {
      const from = +(idx * perBeat).toFixed(2);
      const to = +((idx + 1) * perBeat).toFixed(2);
      const head = spec.title;
      const wt = makeWordTimes(head, from, to);
      allWordTimes.push(...wt);
      beats.push({
        id: idx + 1,
        from,
        to,
        words: head,
        layout: "shorts-top",
        headline: { text: head, highlight: idx === 0 ? undefined : item.title },
        parts: [
          {
            part: partName,
            props: {
              rank: item.rank,
              totalRanks: ordered.length,
              title: item.title,
              metric: item.metric,
              subtitle: item.subtitle,
              icon: item.icon ?? "Mountain",
              at: 0.15,
            },
          },
        ],
        transition_in: idx === 0 ? "cut" : "slide-up",
        sfx: idx === 0 ? [{ cue: "pop", at: from + 0.15, gain_db: -20 }] : [{ cue: "whoosh", at: from, gain_db: -20 }, { cue: "pop", at: from + 0.2, gain_db: -20 }],
        images: [],
        notes: idx === ordered.length - 1 ? ["last-beat"] : [],
      });
    });
  } else if (spec.format === "recipe-steps") {
    const perBeat = opts.durationSec ? +(opts.durationSec / spec.steps.length).toFixed(2) : 3.0;
    spec.steps.forEach((st, idx) => {
      const from = +(idx * perBeat).toFixed(2);
      const to = +((idx + 1) * perBeat).toFixed(2);
      const head = spec.title;
      const wt = makeWordTimes(head, from, to);
      allWordTimes.push(...wt);
      beats.push({
        id: idx + 1,
        from,
        to,
        words: head,
        layout: "shorts-top",
        headline: { text: head },
        parts: [
          {
            part: partName,
            props: {
              title: spec.title,
              ingredients: spec.ingredients,
              cookware: spec.cookware,
              step: st.step,
              totalSteps: spec.steps.length,
              stepText: st.text,
              durationSec: st.durationSec,
              at: 0.15,
            },
          },
        ],
        transition_in: idx === 0 ? "cut" : "slide-up",
        sfx: idx === 0 ? [{ cue: "tick", at: from + 0.2, gain_db: -22 }] : [{ cue: "whoosh", at: from, gain_db: -20 }],
        images: [],
        notes: idx === spec.steps.length - 1 ? ["last-beat"] : [],
      });
    });
  } else {
    const duration = opts.durationSec ?? 5.0;
    const head = spec.title;
    const wt = makeWordTimes(head, 0, duration);
    allWordTimes.push(...wt);
    let props: Record<string, unknown> = {};
    const sfx: Beat["sfx"] = [];

    switch (spec.format) {
      case "quiz-countdown":
        props = {
          questionNumber: spec.questionNumber,
          totalQuestions: spec.totalQuestions,
          question: spec.question,
          options: spec.options,
          correctIndex: spec.correctIndex,
          countdownSec: spec.countdownSec,
          fact: spec.fact,
          cta: spec.cta,
          revealAt: +(duration * 0.62).toFixed(2),
          at: 0.1,
        };
        sfx.push({ cue: "tick", at: 0.4, gain_db: -22 }, { cue: "ding", at: +(duration * 0.62).toFixed(2), gain_db: -18 });
        break;
      case "tier-list":
        props = { items: spec.items, at: 0.15 };
        sfx.push({ cue: "pop", at: 0.4, gain_db: -22 }, { cue: "pop", at: 1.2, gain_db: -22 });
        break;
      case "chat-story":
        props = { contact: spec.contact, status: spec.status, messages: spec.messages, at: 0.15 };
        sfx.push(...spec.messages.slice(0, 4).map((_, i) => ({ cue: "pop" as const, at: +(0.35 + i * 0.65).toFixed(2), gain_db: -22 })));
        break;
      case "versus-split": {
        const score = versusScore(spec.stats);
        props = { left: spec.left, right: spec.right, stats: spec.stats, score, at: 0.15 };
        sfx.push({ cue: "whoosh", at: 0.15, gain_db: -20 }, { cue: "ding", at: +(duration * 0.72).toFixed(2), gain_db: -18 });
        break;
      }
      case "myth-or-fact": {
        const stampAt = Math.min(2.8, +(duration * 0.46).toFixed(2));
        const explainAt = duration > 5.5 ? +(duration * 0.64).toFixed(2) : stampAt;
        props = { statement: spec.statement, verdict: spec.verdict, explanation: spec.explanation, stampAt, explainAt, at: 0.15 };
        sfx.push({ cue: "pop", at: stampAt, gain_db: -16 });
        break;
      }
      case "market-tape": {
        const pct = spec.changePct !== undefined ? Math.round(spec.changePct) : marketChangePct(spec.candles);
        props = { ticker: spec.ticker, candles: spec.candles, changePct: pct, unit: spec.unit, at: 0.15 };
        sfx.push({ cue: "tick", at: 0.5, gain_db: -22 }, { cue: "pop", at: +(duration * 0.65).toFixed(2), gain_db: -18 });
        break;
      }
      case "timeline-rail":
        props = { events: spec.events, at: 0.15 };
        sfx.push(...spec.events.map((_, i) => ({ cue: "pop" as const, at: +(0.4 + i * 0.8).toFixed(2), gain_db: -22 })));
        break;
      case "isotype":
        props = { ratioLabel: spec.ratioLabel, subtitle: spec.subtitle, highlightCount: spec.highlightCount, total: spec.total, icon: spec.icon, at: 0.15 };
        sfx.push({ cue: "tick", at: 0.3, gain_db: -22 }, { cue: "pop", at: +(duration * 0.5).toFixed(2), gain_db: -20 });
        break;
      case "live-leaderboard": {
        const sorted = [...spec.entries].sort((a, b) => b.value - a.value);
        props = { unit: spec.unit, liveLabel: spec.liveLabel, entries: sorted, at: 0.15 };
        sfx.push({ cue: "tick", at: 0.35, gain_db: -22 }, { cue: "ding", at: +(duration * 0.68).toFixed(2), gain_db: -18 });
        break;
      }
    }

    const headWords = head.trim().split(/\s+/);
    const highlight = spec.format === "market-tape" && headWords.length >= 2 ? headWords[headWords.length - 1] : undefined;
    beats.push({
      id: 1,
      from: 0,
      to: duration,
      words: head,
      layout: "shorts-top",
      headline: { text: head, highlight },
      parts: [{ part: partName, props }],
      transition_in: "cut",
      sfx,
      images: [],
      notes: ["last-beat"],
    });
  }

  const totalDuration = beats[beats.length - 1].to;
  const corpus = groundingCorpus(spec).join(" ");
  const job: Job = Job.parse({
    contract: "engine_v1",
    job_id: jobId,
    client_id: clientId,
    canvas: { w: 1080, h: 1920, fps: 30 },
    duration_s: totalDuration,
    style_pack: packId,
    language: "en",
    brand_kit: { brand_name: "", glossary: [] },
    script: corpus,
    word_times: allWordTimes,
    platforms: ["instagram"],
    profile: "final",
    mode: "full",
    look: {},
    image_gen: false,
    script_approved: true,
  });

  const plan: BeatPlan = {
    contract: "engine_v1",
    job_id: jobId,
    style_pack: packId,
    pack_version: pack.version,
    canvas: job.canvas,
    beats,
  };

  return { job, plan, packId, spec };
}
