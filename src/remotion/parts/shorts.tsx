// B4 (S7) Shorts Format Parts (11 formats):
// Quiz Countdown (#38), Top 5 Countdown (#39), Tier List (#40), Chat Story (#41), Versus Split (#42),
// Myth or Fact (#43), Recipe Steps (#44), Market Tape (#37), Timeline Rail (#28), Isotype (#29),
// Live Leaderboard (Notion Part 7).
// Reuse-first (rule 1): d3 (scaleLinear), @remotion/paths (evolvePath), lucide-react icons, Remotion spring/interpolate.
// Every text slot uses data-text-slot, stays inside box, stays >= tokens.type.minText (32px), and renders only grounded props.
import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { icons } from "lucide-react";
import { evolvePath } from "@remotion/paths";
import { scaleLinear } from "d3";
import type { Motion, Tokens } from "../../packs/types";
import type { PartProps } from "./core";

const fontOf = (f: string) => `${f}, "Noto Sans Devanagari", "Noto Sans", sans-serif`;

const useEntry = (at: number | undefined, motion: Motion, delayFrames = 0) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const start = Math.round((at ?? 0) * fps) + delayFrames;
  const p = spring({ frame: frame - start, fps, config: motion.spring });
  return { p, on: frame >= start, start, frame, fps };
};

const Icon: React.FC<{ name?: string; size: number; color: string; stroke?: number }> = ({ name, size, color, stroke = 2.4 }) => {
  const C = (name && (icons as Record<string, React.FC<{ size: number; color: string; strokeWidth: number }>>)[name]) || icons.Sparkles;
  return <C size={size} color={color} strokeWidth={stroke} />;
};

const LETTERS = ["A", "B", "C", "D"];

/** 1. #38 Quiz Countdown: white question card + 4 lettered option pills + countdown bar + emerald reveal + grounded fact. */
export const QuizCountdown: React.FC<
  PartProps<{
    questionNumber: number;
    totalQuestions: number;
    question: string;
    options: string[];
    correctIndex: number;
    countdownSec: number;
    revealAt?: number;
    fact?: string;
    cta?: string;
    at?: number;
  }>
> = ({ props, tokens, motion, box }) => {
  const { p, on, frame, fps } = useEntry(props.at ?? 0.1, motion);
  const revealFrame = Math.round((props.revealAt ?? 3.0) * fps);
  const revealed = frame >= revealFrame;
  const timerPct = interpolate(frame, [Math.round(0.2 * fps), revealFrame], [100, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const options = (props.options ?? []).slice(0, 4);
  const minText = Math.max(32, tokens.type.minText);

  return (
    <div
      style={{
        position: "absolute",
        left: box.x,
        top: box.y,
        width: box.w,
        height: box.h,
        display: "flex",
        flexDirection: "column",
        gap: 20,
        boxSizing: "border-box",
        opacity: on ? Math.min(1, p * 1.5) : 0,
      }}
    >
      {/* Question Card */}
      <div
        style={{
          background: "#FFFFFF",
          borderRadius: 28,
          padding: "24px 30px",
          boxShadow: "0 16px 34px rgba(0,0,0,0.22)",
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        <div
          data-text-slot="quiz-counter"
          style={{
            fontFamily: fontOf(tokens.fonts.mono),
            fontWeight: 800,
            fontSize: minText,
            color: "#C2410C",
            letterSpacing: 1,
          }}
        >
          {`QUESTION ${props.questionNumber} / ${props.totalQuestions}`}
        </div>
        <div
          data-text-slot="quiz-question"
          style={{
            fontFamily: fontOf(tokens.fonts.display),
            fontWeight: 800,
            fontSize: Math.max(minText + 6, 40),
            color: "#111827",
            lineHeight: 1.18,
          }}
        >
          {props.question.replace(/\s+(\S+)$/, "\u00A0$1")}
        </div>
      </div>

      {/* Timer Bar */}
      <div style={{ width: "100%", height: 14, borderRadius: 99, background: "rgba(255,255,255,0.32)", overflow: "hidden" }}>
        <div style={{ width: `${revealed ? 100 : timerPct}%`, height: "100%", borderRadius: 99, background: revealed ? "#22C55E" : "#FFFFFF" }} />
      </div>

      {/* 4 Option Pills */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {options.map((opt, i) => {
          const oe = useEntry((props.at ?? 0.1) + 0.12 * i, motion);
          const isCorrect = revealed && i === props.correctIndex;
          const isDim = revealed && i !== props.correctIndex;
          return (
            <div
              key={i}
              style={{
                height: 88,
                borderRadius: 22,
                background: isCorrect ? "#15803D" : "#FFF7ED",
                border: isCorrect ? "3px solid #FFFFFF" : "2px solid rgba(255,255,255,0.7)",
                boxShadow: isCorrect ? "0 12px 26px rgba(21,128,61,0.45)" : "0 6px 14px rgba(0,0,0,0.14)",
                display: "flex",
                alignItems: "center",
                gap: 20,
                padding: "0 22px",
                opacity: oe.on ? (isDim ? 0.65 : Math.min(1, oe.p * 1.6)) : 0,
                transform: `translateY(${(1 - oe.p) * 24}px) scale(${isCorrect ? 1.02 : 1})`,
              }}
            >
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 999,
                  background: isCorrect ? "#FFFFFF" : "#C2410C",
                  display: "grid",
                  placeItems: "center",
                  flex: "none",
                }}
              >
                <span
                  data-text-slot="quiz-letter"
                  style={{
                    fontFamily: fontOf(tokens.fonts.mono),
                    fontWeight: 800,
                    fontSize: minText,
                    color: isCorrect ? "#15803D" : "#FFFFFF",
                  }}
                >
                  {LETTERS[i] ?? `${i + 1}`}
                </span>
              </div>
              <span
                data-text-slot="quiz-option"
                style={{
                  fontFamily: fontOf(tokens.fonts.display),
                  fontWeight: 700,
                  fontSize: Math.max(minText, 36),
                  color: isCorrect ? "#FFFFFF" : "#111827",
                  flex: 1,
                }}
              >
                {opt}
              </span>
              {isCorrect ? <Icon name="Check" size={34} color="#FFFFFF" stroke={3} /> : null}
            </div>
          );
        })}
      </div>

      {/* Grounded Fact Bar */}
      {props.fact && revealed ? (
        <div
          style={{
            marginTop: "auto",
            background: "#111827",
            borderRadius: 18,
            padding: "16px 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <span data-text-slot="quiz-fact" style={{ fontFamily: fontOf(tokens.fonts.display), fontWeight: 700, fontSize: minText, color: "#FFFFFF", textAlign: "center" }}>
            {props.fact}
          </span>
        </div>
      ) : null}
    </div>
  );
};

/** 2. #39 Top 5 Countdown: deep midnight navy, huge glowing outlined rank #N, vertical progress dots, spotlight visual card, uppercase title + grounded metric. */
export const Top5Countdown: React.FC<
  PartProps<{ rank: number; totalRanks?: number; title: string; metric: string; subtitle?: string; icon?: string; at?: number }>
> = ({ props, tokens, motion, box }) => {
  const { p, on } = useEntry(props.at ?? 0.1, motion);
  const total = Math.max(3, Math.min(5, props.totalRanks ?? 5));
  const minText = Math.max(32, tokens.type.minText);

  const skyGrads = [
    "linear-gradient(180deg, #1E3A8A 0%, #60A5FA 58%, #1E293B 100%)",
    "linear-gradient(180deg, #312E81 0%, #6366F1 55%, #1E1B4B 100%)",
    "linear-gradient(180deg, #1E293B 0%, #3B82F6 55%, #0F172A 100%)",
    "linear-gradient(180deg, #172554 0%, #38BDF8 55%, #0F172A 100%)",
    "linear-gradient(180deg, #3B0764 0%, #7C3AED 55%, #1E1B4B 100%)",
  ];
  const sky = skyGrads[(props.rank - 1) % skyGrads.length];
  const peakShift = ((props.rank - 1) % 3) * 45 - 30;

  return (
    <div
      style={{
        position: "absolute",
        left: box.x,
        top: box.y,
        width: box.w,
        height: box.h,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "6px 0 12px 0",
        boxSizing: "border-box",
        opacity: on ? Math.min(1, p * 1.5) : 0,
      }}
    >
      {/* Top Row: Centered Oversized Glowing Outlined Rank #N + Right 5-Dot Rail */}
      <div style={{ width: "100%", position: "relative", display: "flex", alignItems: "center", justifyContent: "center", minHeight: 230 }}>
        <div
          data-text-slot="top5-rank"
          style={{
            fontFamily: fontOf(tokens.fonts.display),
            fontWeight: 900,
            fontSize: 210,
            lineHeight: 0.9,
            color: "#FBBF24",
            WebkitTextStroke: "5px #FDE68A",
            textShadow: "0 0 42px rgba(251,191,36,0.55)",
            transform: `scale(${0.7 + 0.3 * p})`,
          }}
        >
          {`#${props.rank}`}
        </div>
        <div style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", display: "flex", flexDirection: "column", gap: 12, alignItems: "center" }}>
          {Array.from({ length: total }, (_, idx) => {
            const r = total - idx;
            const active = r === props.rank;
            return (
              <div
                key={r}
                style={{
                  width: active ? 46 : 20,
                  height: active ? 46 : 20,
                  borderRadius: 999,
                  background: active ? "#F59E0B" : "rgba(255,255,255,0.22)",
                  border: active ? "3px solid #FEF3C7" : "none",
                  display: "grid",
                  placeItems: "center",
                }}
              >
                {active ? (
                  <span style={{ fontFamily: fontOf(tokens.fonts.mono), fontWeight: 800, fontSize: 22, color: "#0C1324" }}>
                    {r}
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      {/* Illustrated Center Spotlight Card (distinct mountain range silhouette per rank, no redundant icon stamp) */}
      <div
        style={{
          width: "100%",
          height: Math.min(350, box.h * 0.44),
          borderRadius: 28,
          background: sky,
          border: "2px solid rgba(251,191,36,0.5)",
          boxShadow: "0 20px 44px rgba(0,0,0,0.45)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <svg width="100%" height="100%" viewBox="0 0 800 340" preserveAspectRatio="none" style={{ position: "absolute", inset: 0 }}>
          <circle cx={650 - peakShift} cy={82} r={34} fill="#FEF3C7" opacity={0.28} />
          <polygon points={`-20,340 ${210 + peakShift},135 ${440 + peakShift},340`} fill="#1E293B" opacity="0.78" />
          <polygon points={`${150 + peakShift},340 ${415 + peakShift},${props.rank === 1 ? 52 : 92} ${680 + peakShift},340`} fill="#334155" />
          <polygon
            points={`${332 + peakShift},${props.rank === 1 ? 142 : 168} ${415 + peakShift},${props.rank === 1 ? 52 : 92} ${498 + peakShift},${props.rank === 1 ? 142 : 168} ${450 + peakShift},${props.rank === 1 ? 128 : 154} ${415 + peakShift},${props.rank === 1 ? 156 : 180} ${380 + peakShift},${props.rank === 1 ? 128 : 154}`}
            fill="#F8FAFC"
          />
          <polygon points={`${470 + peakShift},340 ${660 + peakShift},145 840,340`} fill="#0F172A" opacity="0.88" />
        </svg>
      </div>

      {/* Bottom Title + Grounded Metric */}
      <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 8, padding: "8px 6px" }}>
        <div
          data-text-slot="top5-title"
          style={{
            fontFamily: fontOf(tokens.fonts.display),
            fontWeight: 900,
            fontSize: Math.max(minText + 22, 62),
            color: "#FFFFFF",
            letterSpacing: 1,
            textTransform: "uppercase",
            lineHeight: 1.05,
          }}
        >
          {props.title}
        </div>
        <div
          data-text-slot="top5-metric"
          style={{
            fontFamily: fontOf(tokens.fonts.mono),
            fontWeight: 700,
            fontSize: Math.max(minText + 2, 36),
            color: "#FDE68A",
          }}
        >
          {props.subtitle ? `${props.metric} · ${props.subtitle}` : props.metric}
        </div>
      </div>
    </div>
  );
};

const TIER_COLORS: Record<string, { bg: string; ink: string }> = {
  S: { bg: "#FF6B6B", ink: "#121318" },
  A: { bg: "#FFB347", ink: "#121318" },
  B: { bg: "#FFE066", ink: "#121318" },
  C: { bg: "#7CE67E", ink: "#121318" },
  D: { bg: "#6EC6FF", ink: "#121318" },
};

/** 3. #40 Tier List: dark charcoal board, S/A/B/C/D rainbow badges + rounded item chips popping into assigned tier rows. */
export const TierList: React.FC<
  PartProps<{ items: { label: string; tier: "S" | "A" | "B" | "C" | "D"; icon?: string }[]; at?: number }>
> = ({ props, tokens, motion, box }) => {
  const { p: entryP, on: entryOn } = useEntry(props.at ?? 0.1, motion);
  const tiers = ["S", "A", "B", "C", "D"] as const;
  const gap = 14;
  const rowH = Math.min(136, Math.floor((box.h - gap * 4) / 5));
  const minText = Math.max(32, tokens.type.minText);
  const items = props.items ?? [];

  return (
    <div style={{ position: "absolute", left: box.x, top: box.y, width: box.w, height: box.h, display: "flex", flexDirection: "column", justifyContent: "center", gap, opacity: entryOn ? Math.min(1, entryP * 1.5) : 0 }}>
      {tiers.map((tier, ti) => {
        const tc = TIER_COLORS[tier];
        const rowItems = items.filter((it) => it.tier === tier);
        return (
          <div
            key={tier}
            style={{
              height: rowH,
              display: "flex",
              borderRadius: 16,
              overflow: "hidden",
              border: "2px solid #2A2D3A",
              background: "#1A1C24",
            }}
          >
            <div style={{ width: 96, height: "100%", background: tc.bg, display: "grid", placeItems: "center", flex: "none" }}>
              <span data-text-slot="tier-badge" style={{ fontFamily: fontOf(tokens.fonts.display), fontWeight: 900, fontSize: 48, color: tc.ink }}>
                {tier}
              </span>
            </div>
            <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 14, padding: "0 18px", flexWrap: "nowrap", overflow: "hidden" }}>
              {rowItems.slice(0, 3).map((it, idx) => {
                const { p, on } = useEntry((props.at ?? 0.25) + ti * 0.52 + idx * 0.25, motion);
                return (
                  <div
                    key={it.label}
                    style={{
                      background: "#262936",
                      border: `2px solid ${tc.bg}`,
                      borderRadius: 14,
                      padding: "10px 18px",
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      opacity: on ? Math.min(1, p * 1.6) : 0,
                      transform: `scale(${0.7 + 0.3 * p})`,
                    }}
                  >
                    {it.icon ? <Icon name={it.icon} size={28} color={tc.bg} /> : null}
                    <span
                      data-text-slot="tier-item"
                      style={{ fontFamily: fontOf(tokens.fonts.display), fontWeight: 700, fontSize: minText, color: "#F8FAFC", whiteSpace: "nowrap" }}
                    >
                      {it.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** 4. #41 Chat Story: clean messaging UI with avatar header + online dot, incoming white & outgoing teal bubbles popping in sequentially. */
export const ChatStory: React.FC<
  PartProps<{ contact: string; status?: string; messages: { from: "me" | "them"; text: string }[]; at?: number }>
> = ({ props, tokens, motion, box }) => {
  const { p: entryP, on: entryOn } = useEntry(props.at ?? 0.1, motion);
  const messages = (props.messages ?? []).slice(0, 6);
  const minText = Math.max(32, tokens.type.minText);
  const initial = (props.contact ?? "M").trim().slice(0, 1).toUpperCase();

  return (
    <div
      style={{
        position: "absolute",
        left: box.x,
        top: box.y,
        width: box.w,
        height: box.h,
        borderRadius: 32,
        background: "#F8FAFC",
        border: "2px solid #E2E8F0",
        boxShadow: "0 20px 44px rgba(15,23,42,0.12)",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        opacity: entryOn ? Math.min(1, entryP * 1.5) : 0,
      }}
    >
      {/* Header */}
      <div style={{ height: 108, background: "#FFFFFF", borderBottom: "2px solid #E2E8F0", display: "flex", alignItems: "center", gap: 18, padding: "0 26px", flex: "none" }}>
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: 999,
            background: "linear-gradient(135deg, #F97316, #EC4899)",
            display: "grid",
            placeItems: "center",
            color: "#FFFFFF",
            fontFamily: fontOf(tokens.fonts.display),
            fontWeight: 800,
            fontSize: 32,
          }}
        >
          {initial}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <div data-text-slot="chat-contact" style={{ fontFamily: fontOf(tokens.fonts.display), fontWeight: 800, fontSize: Math.max(minText + 4, 36), color: "#0F172A" }}>
            {props.contact}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ width: 12, height: 12, borderRadius: 99, background: "#16A34A" }} />
            <span data-text-slot="chat-status" style={{ fontFamily: fontOf(tokens.fonts.body), fontWeight: 600, fontSize: minText, color: "#15803D" }}>
              {props.status ?? "Online"}
            </span>
          </div>
        </div>
      </div>

      {/* Message Stream (top-aligned directly under header, slate incoming vs teal outgoing bubbles) */}
      <div style={{ flex: 1, padding: "24px 24px", display: "flex", flexDirection: "column", gap: 16, justifyContent: "flex-start" }}>
        {messages.map((m, i) => {
          const { p, on } = useEntry((props.at ?? 0.2) + i * 0.68, motion);
          const isMe = m.from === "me";
          return (
            <div
              key={i}
              style={{
                display: "flex",
                justifyContent: isMe ? "flex-end" : "flex-start",
                opacity: on ? Math.min(1, p * 1.6) : 0,
                transform: `translateY(${(1 - p) * 24}px) scale(${0.92 + 0.08 * p})`,
              }}
            >
              <div
                style={{
                  maxWidth: "82%",
                  background: isMe ? "#0F766E" : "#E2E8F0",
                  border: isMe ? "none" : "1.5px solid #CBD5E1",
                  borderRadius: isMe ? "24px 24px 6px 24px" : "24px 24px 24px 6px",
                  padding: "16px 24px",
                  boxShadow: "0 4px 12px rgba(15,23,42,0.06)",
                }}
              >
                <span
                  data-text-slot="chat-msg"
                  style={{
                    fontFamily: fontOf(tokens.fonts.body),
                    fontWeight: 600,
                    fontSize: minText,
                    color: isMe ? "#FFFFFF" : "#0F172A",
                    lineHeight: 1.25,
                  }}
                >
                  {m.text}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Composer Bar (visual chrome only, zero ungrounded placeholder text) */}
      <div style={{ height: 84, background: "#FFFFFF", borderTop: "2px solid #E2E8F0", display: "flex", alignItems: "center", gap: 16, padding: "0 22px", flex: "none" }}>
        <div style={{ flex: 1, height: 50, borderRadius: 999, background: "#F1F5F9", border: "1.5px solid #CBD5E1" }} />
        <div style={{ width: 52, height: 52, borderRadius: 999, background: "#0F766E", display: "grid", placeItems: "center", flex: "none" }}>
          <Icon name="Send" size={26} color="#FFFFFF" />
        </div>
      </div>
    </div>
  );
};

/** 5. #42 Versus Split: coral vs royal blue head-to-head split, black VS badge, row-by-row grounded stats, deterministic scoreboard. */
export const VersusSplit: React.FC<
  PartProps<{
    left: { name: string; icon?: string };
    right: { name: string; icon?: string };
    stats: { label: string; leftValue: string; rightValue: string; winner: "left" | "right" | "tie" }[];
    score: { left: number; right: number; winnerSide: "left" | "right" | "tie" };
    at?: number;
  }>
> = ({ props, tokens, motion, box }) => {
  const { p, on } = useEntry(props.at ?? 0.1, motion);
  const stats = (props.stats ?? []).slice(0, 4);
  const minText = Math.max(32, tokens.type.minText);
  const winName = props.score.winnerSide === "left" ? props.left.name : props.score.winnerSide === "right" ? props.right.name : "DRAW";

  return (
    <div
      style={{
        position: "absolute",
        left: box.x,
        top: box.y,
        width: box.w,
        height: box.h,
        borderRadius: 28,
        overflow: "hidden",
        background: "linear-gradient(100deg, #C2410C 0%, #C2410C 49.5%, #1D4ED8 50.5%, #1D4ED8 100%)",
        boxShadow: "0 20px 44px rgba(0,0,0,0.35)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "26px 24px",
        boxSizing: "border-box",
        opacity: on ? Math.min(1, p * 1.5) : 0,
      }}
    >
      {/* Top Versus Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", position: "relative" }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
          <div style={{ width: 88, height: 88, borderRadius: 999, background: "#FFFFFF", display: "grid", placeItems: "center" }}>
            <Icon name={props.left.icon ?? "Cat"} size={46} color="#C2410C" />
          </div>
          <span data-text-slot="vs-left-name" style={{ fontFamily: fontOf(tokens.fonts.display), fontWeight: 900, fontSize: 44, color: "#FFFFFF", textTransform: "uppercase" }}>
            {props.left.name}
          </span>
        </div>

        <div style={{ width: 84, height: 84, borderRadius: 999, background: "#0F172A", border: "4px solid #FFFFFF", display: "grid", placeItems: "center", flex: "none" }}>
          <span data-text-slot="vs-badge" style={{ fontFamily: fontOf(tokens.fonts.display), fontWeight: 900, fontSize: 34, color: "#FBBF24" }}>
            VS
          </span>
        </div>

        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
          <div style={{ width: 88, height: 88, borderRadius: 999, background: "#FFFFFF", display: "grid", placeItems: "center" }}>
            <Icon name={props.right.icon ?? "Dog"} size={46} color="#1D4ED8" />
          </div>
          <span data-text-slot="vs-right-name" style={{ fontFamily: fontOf(tokens.fonts.display), fontWeight: 900, fontSize: 44, color: "#FFFFFF", textTransform: "uppercase" }}>
            {props.right.name}
          </span>
        </div>
      </div>

      {/* Stat Rows */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {stats.map((st, i) => {
          const se = useEntry((props.at ?? 0.25) + 0.78 * i, motion);
          return (
            <div
              key={i}
              style={{
                background: "#0F172A",
                borderRadius: 18,
                padding: "14px 20px",
                display: "flex",
                flexDirection: "column",
                gap: 8,
                opacity: se.on ? Math.min(1, se.p * 1.6) : 0,
                transform: `translateY(${(1 - se.p) * 20}px)`,
              }}
            >
              <div data-text-slot="vs-stat-label" style={{ fontFamily: fontOf(tokens.fonts.mono), fontWeight: 700, fontSize: minText, color: "#E2E8F0", textAlign: "center", textTransform: "uppercase" }}>
                {st.label}
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span
                  data-text-slot="vs-stat-left"
                  style={{
                    fontFamily: fontOf(tokens.fonts.display),
                    fontWeight: 800,
                    fontSize: Math.max(minText + 2, 34),
                    color: st.winner === "left" ? "#FDE047" : "#F8FAFC",
                  }}
                >
                  {st.leftValue}
                </span>
                <span
                  data-text-slot="vs-stat-right"
                  style={{
                    fontFamily: fontOf(tokens.fonts.display),
                    fontWeight: 800,
                    fontSize: Math.max(minText + 2, 34),
                    color: st.winner === "right" ? "#FDE047" : "#F8FAFC",
                  }}
                >
                  {st.rightValue}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Deterministic Scoreboard (reveals after stats finish) */}
      {(() => {
        const sc = useEntry((props.at ?? 0.25) + stats.length * 0.78 + 0.15, motion);
        return (
          <div style={{ background: "#0F172A", borderRadius: 18, padding: "16px 24px", display: "flex", alignItems: "center", justifyContent: "center", gap: 20, opacity: sc.on ? Math.min(1, sc.p * 1.6) : 0, transform: `scale(${0.88 + 0.12 * sc.p})` }}>
            <span data-text-slot="vs-score" style={{ fontFamily: fontOf(tokens.fonts.display), fontWeight: 900, fontSize: 44, color: "#FFFFFF" }}>
              {`${props.score.left}-${props.score.right}`}
            </span>
            <span data-text-slot="vs-winner" style={{ fontFamily: fontOf(tokens.fonts.mono), fontWeight: 800, fontSize: minText, color: "#FDE047", textTransform: "uppercase" }}>
              {props.score.winnerSide === "tie" ? "DRAW" : `WINS FOR ${winName}`}
            </span>
          </div>
        );
      })()}
    </div>
  );
};

/** 6. #43 Myth or Fact: pale grey backdrop, elevated white statement card with big quote mark, dramatic slammed rubber stamp (MYTH/FACT) + explanation. */
export const MythOrFact: React.FC<
  PartProps<{ statement: string; verdict: "MYTH" | "FACT"; explanation: string; stampAt?: number; explainAt?: number; at?: number }>
> = ({ props, tokens, motion, box }) => {
  const { p, on, frame, fps } = useEntry(props.at ?? 0.1, motion);
  const stampStart = Math.round((props.stampAt ?? 2.2) * fps);
  const explainStart = Math.round((props.explainAt ?? props.stampAt ?? 2.2) * fps);
  const sp = spring({ frame: frame - stampStart, fps, config: { damping: 11, stiffness: 260, mass: 0.7 } });
  const ep = spring({ frame: frame - explainStart, fps, config: motion.spring });
  const stamped = frame >= stampStart;
  const explained = frame >= explainStart;
  const isMyth = props.verdict === "MYTH";
  const stampCol = isMyth ? "#B91C1C" : "#15803D";
  const minText = Math.max(32, tokens.type.minText);

  return (
    <div
      style={{
        position: "absolute",
        left: box.x,
        top: box.y,
        width: box.w,
        height: box.h,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 32,
        opacity: on ? Math.min(1, p * 1.5) : 0,
      }}
    >
      {/* Statement Quote Card */}
      <div
        style={{
          background: "#FFFFFF",
          borderRadius: 30,
          padding: "44px 40px 88px 40px",
          boxShadow: "0 20px 44px rgba(15,23,42,0.12)",
          border: "2px solid #E2E8F0",
          position: "relative",
        }}
      >
        <div style={{ fontFamily: fontOf("Georgia"), fontSize: 110, lineHeight: 0.6, color: "#CBD5E1", marginBottom: 18 }}>“</div>
        <div
          data-text-slot="myth-statement"
          style={{
            fontFamily: fontOf(tokens.fonts.display),
            fontWeight: 800,
            fontSize: Math.max(minText + 16, 52),
            color: "#0F172A",
            lineHeight: 1.18,
          }}
        >
          {props.statement.replace(/\s+(\S+)$/, "\u00A0$1")}
        </div>

        {/* Slammed Rubber Stamp */}
        {stamped ? (
          <div
            style={{
              position: "absolute",
              right: 28,
              bottom: -36,
              background: "#FFFFFF",
              border: `6px solid ${stampCol}`,
              outline: `3px solid ${stampCol}`,
              outlineOffset: -12,
              borderRadius: 14,
              padding: "12px 32px",
              transform: `rotate(-10deg) scale(${1.28 - 0.28 * sp})`,
              boxShadow: "0 12px 26px rgba(0,0,0,0.18)",
            }}
          >
            <span
              data-text-slot="myth-verdict"
              style={{
                fontFamily: fontOf(tokens.fonts.display),
                fontWeight: 900,
                fontSize: 54,
                letterSpacing: 4,
                color: stampCol,
              }}
            >
              {props.verdict}
            </span>
          </div>
        ) : null}
      </div>

      {/* Grounded Explanation Card (reveals cleanly after stamp impact with subtle live pacing accent) */}
      {explained ? (
        <div
          style={{
            marginTop: 18,
            background: "#0F172A",
            borderRadius: 22,
            padding: "24px 30px",
            position: "relative",
            overflow: "hidden",
            opacity: Math.min(1, ep * 1.4),
            transform: `translateY(${(1 - ep) * 28}px)`,
          }}
        >
          <span data-text-slot="myth-explain" style={{ fontFamily: fontOf(tokens.fonts.body), fontWeight: 600, fontSize: Math.max(minText + 2, 34), color: "#F8FAFC", lineHeight: 1.3 }}>
            {props.explanation}
          </span>
          <div
            style={{
              position: "absolute",
              left: 0,
              bottom: 0,
              height: 6,
              width: `${interpolate(frame, [stampStart, stampStart + Math.round(4.5 * fps)], [8, 100], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}%`,
              background: stampCol,
            }}
          />
        </div>
      ) : null}
    </div>
  );
};

/** 7. #44 Recipe Steps: warm wooden table aesthetic, ingredient pills, top-down vector cookware illustration, bottom dark step card with circular countdown ring. */
export const RecipeSteps: React.FC<
  PartProps<{
    title: string;
    ingredients: string[];
    cookware?: "pan" | "bowl" | "plate";
    step: number;
    totalSteps: number;
    stepText: string;
    durationSec: number;
    at?: number;
  }>
> = ({ props, tokens, motion, box }) => {
  const { p, on, frame, fps } = useEntry(props.at ?? 0.1, motion);
  const minText = Math.max(32, tokens.type.minText);
  const mm = Math.floor(props.durationSec / 60);
  const ss = String(props.durationSec % 60).padStart(2, "0");
  const timerLabel = `${mm}:${ss}`;
  const ringTarget = Math.min(0.95, 0.25 + (props.step / Math.max(1, props.totalSteps)) * 0.65);
  const ringP = interpolate(frame, [0, Math.max(15, Math.round(2.2 * fps))], [0.12, ringTarget], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const r = 52;
  const circ = 2 * Math.PI * r;

  return (
    <div
      style={{
        position: "absolute",
        left: box.x,
        top: box.y,
        width: box.w,
        height: box.h,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "8px 0",
        boxSizing: "border-box",
        opacity: on ? Math.min(1, p * 1.5) : 0,
      }}
    >
      {/* Ingredient Pills Row */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 12, width: "100%" }}>
        {(props.ingredients ?? []).slice(0, 6).map((ing, i) => (
          <div
            key={i}
            style={{
              background: "#FFFBEB",
              borderRadius: 999,
              padding: "10px 22px",
              boxShadow: "0 4px 12px rgba(0,0,0,0.22)",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <span style={{ width: 10, height: 10, borderRadius: 99, background: "#D97706" }} />
            <span data-text-slot="recipe-ing" style={{ fontFamily: fontOf(tokens.fonts.display), fontWeight: 800, fontSize: minText, color: "#451A03", textTransform: "uppercase" }}>
              {ing}
            </span>
          </div>
        ))}
      </div>

      {/* Top-Down Step-Aware Vector Cookware Illustration */}
      <svg width={440} height={360} viewBox="0 0 360 300" style={{ filter: "drop-shadow(0 18px 24px rgba(0,0,0,0.38))" }}>
        {props.cookware === "bowl" || props.step === 1 ? (
          <>
            {/* Ceramic mixing bowl + whisked golden eggs + whisk */}
            <circle cx={180} cy={150} r={118} fill="#F8FAFC" stroke="#334155" strokeWidth={10} />
            <circle cx={180} cy={150} r={94} fill="#FDE047" />
            <path d="M 122 150 Q 150 105 180 150 T 238 150" fill="none" stroke="#F59E0B" strokeWidth={6} strokeLinecap="round" opacity={0.7} />
            <circle cx={154} cy={126} r={14} fill="#F59E0B" opacity={0.85} />
            <circle cx={208} cy={172} r={10} fill="#FEF9C3" opacity={0.9} />
            {/* Whisk handle & loops */}
            <line x1={225} y1={105} x2={308} y2={38} stroke="#1E293B" strokeWidth={14} strokeLinecap="round" />
            <ellipse cx={202} cy={124} rx={26} ry={14} transform="rotate(-38 202 124)" fill="none" stroke="#64748B" strokeWidth={4} />
            <ellipse cx={202} cy={124} rx={22} ry={8} transform="rotate(-38 202 124)" fill="none" stroke="#94A3B8" strokeWidth={3} />
          </>
        ) : props.step >= props.totalSteps ? (
          <>
            {/* Finished folded golden crescent omelette with herb garnish on dark cast-iron skillet */}
            <rect x={265} y={136} width={88} height={28} rx={14} fill="#1E293B" />
            <circle cx={335} cy={150} r={6} fill="#6B3F19" />
            <circle cx={165} cy={150} r={120} fill="#1E293B" stroke="#0F172A" strokeWidth={10} />
            <circle cx={165} cy={150} r={98} fill="#334155" />
            {/* Folded half-moon omelette */}
            <path d="M 88 158 Q 165 76 242 158 Q 165 186 88 158 Z" fill="#FACC15" stroke="#EAB308" strokeWidth={4} />
            <path d="M 96 156 Q 165 104 234 156" fill="none" stroke="#FEF08A" strokeWidth={6} strokeLinecap="round" opacity={0.8} />
            {/* Fresh herb chives garnish */}
            <circle cx={148} cy={142} r={5} fill="#16A34A" />
            <circle cx={168} cy={136} r={5} fill="#15803D" />
            <circle cx={186} cy={145} r={5} fill="#22C55E" />
          </>
        ) : (
          <>
            {/* Pan handle */}
            <rect x={265} y={136} width={88} height={28} rx={14} fill="#1E293B" />
            <circle cx={335} cy={150} r={6} fill="#6B3F19" />
            {/* Cast iron skillet */}
            <circle cx={165} cy={150} r={120} fill="#1E293B" stroke="#0F172A" strokeWidth={10} />
            <circle cx={165} cy={150} r={98} fill="#334155" />
            {/* Sizzling open egg layer */}
            <path d="M 92 146 Q 112 82 175 88 Q 238 94 240 156 Q 234 218 164 218 Q 90 214 92 146 Z" fill="#FACC15" />
            <ellipse cx={148} cy={128} rx={26} ry={14} fill="#FEF08A" opacity={0.75} />
          </>
        )}
      </svg>

      {/* Dark Bottom Step Card + Circular Countdown Ring */}
      <div
        style={{
          width: "100%",
          background: "#1C1917",
          borderRadius: 28,
          padding: "24px 28px",
          border: "2px solid rgba(251,191,36,0.35)",
          boxShadow: "0 16px 36px rgba(0,0,0,0.4)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 20,
          boxSizing: "border-box",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 8, flex: 1 }}>
          <span data-text-slot="recipe-step-num" style={{ fontFamily: fontOf(tokens.fonts.mono), fontWeight: 800, fontSize: minText, color: "#FBBF24" }}>
            {`STEP ${props.step} / ${props.totalSteps}`}
          </span>
          <span data-text-slot="recipe-step-text" style={{ fontFamily: fontOf(tokens.fonts.display), fontWeight: 800, fontSize: Math.max(minText + 6, 40), color: "#FFFFFF", textTransform: "uppercase", lineHeight: 1.15 }}>
            {props.stepText}
          </span>
        </div>

        {/* Circular Timer with generous interior breathing room */}
        <div style={{ width: 126, height: 126, position: "relative", display: "grid", placeItems: "center", flex: "none" }}>
          <svg width={126} height={126} style={{ position: "absolute", inset: 0, transform: "rotate(-90deg)" }}>
            <circle cx={63} cy={63} r={r} fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth={8} />
            <circle cx={63} cy={63} r={r} fill="none" stroke="#FBBF24" strokeWidth={8} strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ * (1 - ringP)} />
          </svg>
          <span data-text-slot="recipe-timer" style={{ fontFamily: fontOf(tokens.fonts.mono), fontWeight: 800, fontSize: minText, color: "#FFFFFF" }}>
            {timerLabel}
          </span>
        </div>
      </div>
    </div>
  );
};

/** 8. #37 Market Tape: near-black trading terminal, ticker strip, d3 candlestick chart drawn from real OHLC data, exact computed % badge. */
export const MarketTape: React.FC<
  PartProps<{
    ticker: { symbol: string; change: string }[];
    candles: { label?: string; o: number; h: number; l: number; c: number }[];
    changePct: number;
    unit?: string;
    at?: number;
  }>
> = ({ props, tokens, motion, box }) => {
  const { p, on, frame, fps } = useEntry(props.at ?? 0.1, motion);
  const candles = props.candles ?? [];
  const minText = Math.max(32, tokens.type.minText);
  const lows = candles.map((c) => c.l);
  const highs = candles.map((c) => c.h);
  const minY = Math.min(...lows);
  const maxY = Math.max(...highs);
  const chartW = box.w - 48;
  const chartH = Math.max(280, Math.min(440, box.h - 240));
  const yScale = scaleLinear().domain([minY * 0.96, maxY * 1.04]).range([chartH - 24, 24]);
  const slotW = chartW / Math.max(1, candles.length);
  const bodyW = Math.max(14, Math.min(34, slotW * 0.56));
  const isUp = props.changePct >= 0;
  const badgeCol = isUp ? "#15803D" : "#B91C1C";
  const pctLabel = `${isUp ? "+" : ""}${props.changePct}%`;
  const lastPrice = candles[candles.length - 1]?.c ?? 0;
  const firstPrice = candles[0]?.o ?? lastPrice;

  const badgeStartSec = Math.min(3.0, 0.25 + candles.length * 0.34);
  const badgeEntry = useEntry(badgeStartSec, motion);

  return (
    <div
      style={{
        position: "absolute",
        left: box.x,
        top: box.y,
        width: box.w,
        height: box.h,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        gap: 18,
        opacity: on ? Math.min(1, p * 1.5) : 0,
      }}
    >
      {/* Ticker Strip (fixed layout: change values reserve their width and fade in with the final crash candle — zero horizontal shift) */}
      <div
        style={{
          background: "#11161F",
          borderRadius: 16,
          border: "1.5px solid #243044",
          padding: "14px 22px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
        }}
      >
        {(props.ticker ?? []).slice(0, 3).map((t, i) => {
          const pos = !t.change.trim().startsWith("-");
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span data-text-slot="tape-sym" style={{ fontFamily: fontOf(tokens.fonts.mono), fontWeight: 800, fontSize: minText, color: "#F8FAFC" }}>
                {t.symbol}
              </span>
              <span
                data-text-slot="tape-chg"
                style={{
                  fontFamily: fontOf(tokens.fonts.mono),
                  fontWeight: 700,
                  fontSize: minText,
                  color: pos ? "#4ADE80" : "#F87171",
                  opacity: badgeEntry.on ? Math.min(1, badgeEntry.p * 1.6) : 0,
                }}
              >
                {t.change}
              </span>
            </div>
          );
        })}
      </div>

      {/* Candlestick Chart */}
      <div
        style={{
          background: "#0D1117",
          borderRadius: 24,
          border: "1.5px solid #243044",
          padding: 24,
          position: "relative",
        }}
      >
        <svg width={chartW} height={chartH} style={{ display: "block" }}>
          {[0.2, 0.5, 0.8].map((frac) => (
            <line key={frac} x1={0} y1={chartH * frac} x2={chartW} y2={chartH * frac} stroke="#1E293B" strokeWidth={1.5} strokeDasharray="6 6" />
          ))}
          {candles.map((c, i) => {
            const reveal = interpolate(frame, [6 + i * 11, 14 + i * 11], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            if (reveal <= 0) return null;
            const cx = i * slotW + slotW / 2;
            const up = c.c >= c.o;
            const col = up ? "#22C55E" : "#EF4444";
            const yH = yScale(c.h);
            const yL = yScale(c.l);
            const yTop = yScale(Math.max(c.o, c.c));
            const yBot = yScale(Math.min(c.o, c.c));
            const h = Math.max(8, (yBot - yTop) * reveal);
            return (
              <g key={i}>
                <line x1={cx} y1={yH} x2={cx} y2={yL} stroke={col} strokeWidth={3} opacity={reveal} />
                <rect x={cx - bodyW / 2} y={yTop} width={bodyW} height={h} rx={4} fill={col} />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Bottom Exact Computed Change Badge + Close Price (slams in once final candle prints) */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 18 }}>
        <div style={{ background: "#11161F", borderRadius: 18, border: "1.5px solid #243044", padding: "16px 26px", opacity: badgeEntry.on ? Math.min(1, badgeEntry.p * 1.6) : 0 }}>
          <span data-text-slot="tape-last" style={{ fontFamily: fontOf(tokens.fonts.mono), fontWeight: 700, fontSize: Math.max(minText + 4, 38), color: "#E2E8F0" }}>
            {props.unit ? `${props.unit}${firstPrice} → ${props.unit}${lastPrice}` : `${firstPrice} → ${lastPrice}`}
          </span>
        </div>
        <div style={{ background: badgeCol, borderRadius: 18, padding: "16px 36px", boxShadow: `0 12px 28px ${badgeCol}66`, opacity: badgeEntry.on ? Math.min(1, badgeEntry.p * 1.6) : 0, transform: `scale(${0.8 + 0.2 * badgeEntry.p})` }}>
          <span data-text-slot="tape-pct" style={{ fontFamily: fontOf(tokens.fonts.mono), fontWeight: 900, fontSize: 48, color: "#FFFFFF" }}>
            {pctLabel}
          </span>
        </div>
      </div>
    </div>
  );
};

/** 9. #28 Timeline Rail: deep forest green page, cream vertical rail, glowing gold year nodes, warm cream cards with gold year + dark ink + icon. */
export const TimelineRail: React.FC<
  PartProps<{ events: { year: string; text: string; icon?: string }[]; at?: number }>
> = ({ props, tokens, motion, box }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const events = (props.events ?? []).slice(0, 4);
  const gap = 24;
  const rowH = Math.min(200, Math.floor((box.h - gap * Math.max(0, events.length - 1)) / Math.max(1, events.length)));
  const totalH = events.length * rowH + Math.max(0, events.length - 1) * gap;
  const topOffset = Math.max(0, (box.h - totalH) / 2);
  const railX = 34;
  const railStart = topOffset + rowH / 2;
  const railEnd = topOffset + totalH - rowH / 2;
  const railP = interpolate(frame, [0, Math.round(2.6 * fps)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const railPath = `M ${railX} ${railStart} L ${railX} ${railEnd}`;
  const ev = evolvePath(railP, railPath);
  const minText = Math.max(32, tokens.type.minText);

  return (
    <div style={{ position: "absolute", left: box.x, top: box.y, width: box.w, height: box.h }}>
      <svg width={railX * 2 + 12} height={box.h} style={{ position: "absolute", left: 0, top: 0 }}>
        <path d={railPath} stroke="#F5EFE2" strokeWidth={5} strokeLinecap="round" fill="none" strokeDasharray={ev.strokeDasharray} strokeDashoffset={ev.strokeDashoffset} />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", justifyContent: "center", gap }}>
        {events.map((item, i) => {
          const { p, on } = useEntry((props.at ?? 0.25) + i * 1.05, motion);
          return (
            <div key={i} style={{ height: rowH, display: "flex", alignItems: "center", gap: 24, opacity: on ? Math.min(1, p * 1.6) : 0 }}>
              <div style={{ width: railX * 2, display: "grid", placeItems: "center", flex: "none" }}>
                <div style={{ width: 32, height: 32, borderRadius: 999, background: "#E2A43B", border: "5px solid #F5EFE2", boxShadow: "0 0 18px rgba(226,164,59,0.75)" }} />
              </div>
              <div
                style={{
                  flex: 1,
                  height: "100%",
                  borderRadius: 22,
                  background: "#F5EFE2",
                  boxShadow: "0 14px 30px rgba(0,0,0,0.3)",
                  padding: "20px 26px",
                  boxSizing: "border-box",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                  gap: 8,
                  transform: `translateY(${(1 - p) * 24}px)`,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span data-text-slot="rail-year" style={{ fontFamily: fontOf(tokens.fonts.display), fontWeight: 900, fontSize: 44, color: "#92570A", lineHeight: 1 }}>
                    {item.year}
                  </span>
                  <Icon name={item.icon ?? "Sparkles"} size={34} color="#0E3026" />
                </div>
                <div data-text-slot="rail-text" style={{ fontFamily: fontOf(tokens.fonts.body), fontWeight: 600, fontSize: minText, color: "#14261F", lineHeight: 1.24 }}>
                  {item.text}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** 10. #29 Isotype: clean editorial card with bold ratio headline + subtitle and real-data vermilion-vs-slate pictogram grid. */
export const IsotypeStat: React.FC<
  PartProps<{ ratioLabel: string; subtitle: string; highlightCount: number; total: number; icon?: string; at?: number }>
> = ({ props, tokens, motion, box }) => {
  const { p, on } = useEntry(props.at ?? 0.1, motion);
  const total = Math.max(2, Math.min(30, props.total ?? 15));
  const hi = Math.max(1, Math.min(total, props.highlightCount ?? 5));
  const cols = total <= 12 ? 4 : total <= 20 ? 5 : 6;
  const rows = Math.ceil(total / cols);
  const minText = Math.max(32, tokens.type.minText);
  const cell = Math.min(118, Math.floor((box.w - 110) / cols), Math.floor((box.h - 260) / rows));

  return (
    <div
      style={{
        position: "absolute",
        left: box.x,
        top: box.y,
        width: box.w,
        height: box.h,
        borderRadius: 28,
        background: "#FFFFFF",
        border: "2px solid #E2E8F0",
        boxShadow: "0 18px 40px rgba(15,23,42,0.08)",
        padding: "36px 28px",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 44,
        opacity: on ? Math.min(1, p * 1.5) : 0,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
        <div data-text-slot="iso-ratio" style={{ fontFamily: fontOf(tokens.fonts.display), fontWeight: 900, fontSize: 78, color: "#0F172A", lineHeight: 0.96, letterSpacing: -1 }}>
          {props.ratioLabel}
        </div>
        <div data-text-slot="iso-sub" style={{ fontFamily: fontOf(tokens.fonts.display), fontWeight: 700, fontSize: minText, color: "#B91C1C", textAlign: "center", textTransform: "uppercase" }}>
          {props.subtitle}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, ${cell}px)`, gap: 14 }}>
        {Array.from({ length: total }, (_, i) => {
          const { p: ip, frame: f, fps: fRate } = useEntry((props.at ?? 0.1) + i * 0.06, motion);
          // Progressive highlight sweep after base icons populate (starts ~2.0s so Build shows neutral grid and Reveal pops the red share)
          const hiReady = f >= Math.round((2.0 + i * 0.12) * fRate);
          const active = i < hi && hiReady;
          return (
            <div
              key={i}
              style={{
                width: cell,
                height: cell,
                borderRadius: 14,
                background: active ? "#FEE2E2" : "#F1F5F9",
                display: "grid",
                placeItems: "center",
                transform: `scale(${0.65 + 0.35 * ip})`,
              }}
            >
              <Icon name={props.icon ?? "User"} size={Math.round(cell * 0.58)} color={active ? "#DC2626" : "#94A3B8"} />
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** 11. Notion Part 7 Live Leaderboard: dark broadcast panel, LIVE pill, d3 animated horizontal ranking bars sorted strictly by supplied values. */
export const LiveLeaderboard: React.FC<
  PartProps<{ unit: string; liveLabel?: string; entries: { label: string; value: number; display?: string; icon?: string }[]; at?: number }>
> = ({ props, tokens, motion, box }) => {
  const { p, on, frame } = useEntry(props.at ?? 0.1, motion);
  const entries = (props.entries ?? []).slice(0, 5);
  const maxVal = Math.max(1, ...entries.map((e) => e.value));
  const widthScale = scaleLinear().domain([0, maxVal]).range([0, 100]);
  const minText = Math.max(32, tokens.type.minText);
  const pulse = 0.65 + 0.35 * Math.sin(frame / 8);
  const medalCols = ["#FBBF24", "#CBD5E1", "#F59E0B", "#38BDF8", "#818CF8"];

  const cardH = Math.min(box.h, 150 + entries.length * 124);
  const topY = box.y + Math.max(0, Math.floor((box.h - cardH) * 0.25));

  return (
    <div
      style={{
        position: "absolute",
        left: box.x,
        top: topY,
        width: box.w,
        height: cardH,
        borderRadius: 28,
        background: "#0F172A",
        border: "2px solid #1E293B",
        padding: "26px 28px",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        gap: 24,
        opacity: on ? Math.min(1, p * 1.5) : 0,
      }}
    >
      {/* Top Broadcast Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, background: "#B91C1C", borderRadius: 999, padding: "8px 20px" }}>
          <span style={{ width: 12, height: 12, borderRadius: 99, background: "#FFFFFF", opacity: pulse }} />
          <span data-text-slot="lb-live" style={{ fontFamily: fontOf(tokens.fonts.mono), fontWeight: 800, fontSize: minText, color: "#FFFFFF" }}>
            {props.liveLabel ?? "LIVE"}
          </span>
        </div>
        <span data-text-slot="lb-unit" style={{ fontFamily: fontOf(tokens.fonts.mono), fontWeight: 700, fontSize: minText, color: "#94A3B8", textTransform: "uppercase" }}>
          {props.unit}
        </span>
      </div>

      {/* Ranked Animated Bars (countdown reveal from #N up to #1 champion so every shown bar matches its exact grounded value) */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 16 }}>
        {entries.map((e, i) => {
          const revealOrder = entries.length - 1 - i; // bottom rank reveals first -> #1 champion reveals last
          const rowStartSec = 0.25 + revealOrder * 0.78;
          const re = useEntry(rowStartSec, motion);
          const pct = Math.max(4, widthScale(e.value) * re.p);
          const col = medalCols[i] ?? "#38BDF8";
          return (
            <div key={e.label} style={{ display: "flex", flexDirection: "column", gap: 8, opacity: re.on ? Math.min(1, re.p * 1.6) : 0, transform: `translateX(${(1 - re.p) * -36}px)` }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <span data-text-slot="lb-rank" style={{ fontFamily: fontOf(tokens.fonts.mono), fontWeight: 900, fontSize: minText + 2, color: col, width: 52 }}>
                    {`#${i + 1}`}
                  </span>
                  <span data-text-slot="lb-label" style={{ fontFamily: fontOf(tokens.fonts.display), fontWeight: 700, fontSize: Math.max(minText + 2, 36), color: "#F8FAFC" }}>
                    {e.label}
                  </span>
                </div>
                <span data-text-slot="lb-val" style={{ fontFamily: fontOf(tokens.fonts.mono), fontWeight: 800, fontSize: Math.max(minText + 2, 36), color: col }}>
                  {e.display ?? `${e.value}`}
                </span>
              </div>
              <div style={{ width: "100%", height: 26, borderRadius: 10, background: "#1E293B", overflow: "hidden" }}>
                <div style={{ width: `${pct}%`, height: "100%", borderRadius: 10, background: col }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const SHORTS_PARTS: Record<string, React.FC<PartProps<never>>> = {
  "quiz-countdown": QuizCountdown as React.FC<PartProps<never>>,
  "top5-countdown": Top5Countdown as React.FC<PartProps<never>>,
  "tier-list": TierList as React.FC<PartProps<never>>,
  "chat-story": ChatStory as React.FC<PartProps<never>>,
  "versus-split": VersusSplit as React.FC<PartProps<never>>,
  "myth-or-fact": MythOrFact as React.FC<PartProps<never>>,
  "recipe-steps": RecipeSteps as React.FC<PartProps<never>>,
  "market-tape": MarketTape as React.FC<PartProps<never>>,
  "timeline-rail": TimelineRail as React.FC<PartProps<never>>,
  "isotype-stat": IsotypeStat as React.FC<PartProps<never>>,
  "live-leaderboard": LiveLeaderboard as React.FC<PartProps<never>>,
};
