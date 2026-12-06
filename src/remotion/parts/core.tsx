// Core part library (B2). Each part: live HTML/SVG text from props only, timed entries via `at` (seconds into the beat),
// pack tokens for colour/type/radius, and a box it must stay inside. Reuse: lucide-react icons, @remotion/paths,
// @remotion/shapes, remotion spring/interpolate. B3 packs override looks; B2 parts are the shared base.
import React from "react";
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { icons } from "lucide-react";
import { evolvePath } from "@remotion/paths";
import { makeRect } from "@remotion/shapes";
import type { Tokens, Motion } from "../../packs/types";
import type { Box } from "../../plan/zones";
import { MediaPart } from "./media";
import { EXTRA_PARTS } from "./extra";
import { SHORTS_PARTS } from "./shorts";
import { THREE_D_PART_MAP } from "./three3d";
import { CHARACTER_PARTS } from "./characters";
import { PRESENTER_PARTS } from "./presenter";
import { SECTION_A_PARTS } from "./section_a";

export type PartProps<P = Record<string, unknown>> = { props: P; tokens: Tokens; motion: Motion; box: Box };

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

/** 1-3 icon cards (or one badge) that pop in on their spoken word. No text. */
export const IconCards: React.FC<PartProps<{ items: { icon: string; at?: number }[]; variant?: "cards" | "badge" }>> = ({ props, tokens, motion, box }) => {
  const items = props.items.slice(0, 3);
  const n = items.length;
  const size = props.variant === "badge" ? Math.min(box.h * 0.6, 300) : Math.min((box.w - (n - 1) * 32) / n, box.h * 0.7, 260);
  const palette = [tokens.colors.accent2, tokens.colors.accent, tokens.colors.ink];
  const softs = [tokens.colors.soft, tokens.colors.soft2, tokens.colors.bg2 ?? tokens.colors.soft];
  return (
    <div style={{ position: "absolute", left: box.x, top: box.y, width: box.w, height: box.h, display: "flex", gap: 32, justifyContent: "center", alignItems: "center" }}>
      {items.map((it, i) => {
        const { p, on } = useEntry(it.at, motion);
        return (
          <div
            key={i}
            data-part="icon-card"
            style={{
              width: size, height: size, borderRadius: tokens.radius * (size / 220), background: tokens.colors.surface, border: tokens.stroke > 0 ? `${tokens.stroke}px solid ${tokens.colors.ink}` : undefined, boxShadow: tokens.shadow,
              display: "grid", placeItems: "center", opacity: on ? Math.min(1, p * 1.4) : 0,
              transform: `translateY(${(1 - p) * 60}px) scale(${0.7 + 0.3 * p})`, willChange: "transform",
            }}
          >
            <div style={{ width: size * 0.62, height: size * 0.62, borderRadius: tokens.radius * 0.7 * (size / 220), background: softs[i % 3], display: "grid", placeItems: "center" }}>
              <Icon name={it.icon} size={size * 0.34} color={palette[i % 3]} />
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** A spoken number shown large with a short label. The value is always a script token (critic enforces it). */
export const Stat: React.FC<PartProps<{ value: string; label?: string; at?: number }>> = ({ props, tokens, motion, box }) => {
  const { p, on } = useEntry(props.at, motion);
  const ring = Math.min(box.w * 0.92, box.h / 0.62 * 0.88);
  const cardH = ring * 0.62;
  // fit both the big value and the label comfortably inside cardH with >= 20% vertical padding across 9:16, 4:5, 1:1, 16:9
  const valueSize = Math.min(cardH * 0.52, 260, (ring * 0.78) / Math.max(1, props.value.length * 0.62));
  const labelSize = Math.min(tokens.type.label, Math.max(24, Math.floor(cardH * 0.14)));
  const { path } = makeRect({ width: ring, height: cardH, cornerRadius: tokens.radius * 1.5 });
  const ev = evolvePath(Math.min(1, p), path);
  return (
    <div style={{ position: "absolute", left: box.x + (box.w - ring) / 2, top: box.y + (box.h - cardH) / 2, width: ring, height: cardH, borderRadius: tokens.radius * 1.1, boxShadow: tokens.shadow }}>
      <svg width={ring} height={cardH} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <path d={path} fill={tokens.colors.surface} stroke={tokens.stroke >= 4 ? tokens.colors.ink : tokens.colors.accent} strokeWidth={Math.max(6, tokens.stroke)} strokeDasharray={ev.strokeDasharray} strokeDashoffset={ev.strokeDashoffset} opacity={on ? 1 : 0} />
      </svg>
      <div style={{ position: "absolute", inset: 0, padding: "12px 24px", boxSizing: "border-box", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", opacity: on ? 1 : 0 }}>
        <div data-text-slot="stat-value" style={{ fontFamily: tokens.fonts.display, fontWeight: 900, fontSize: valueSize, lineHeight: 1, color: tokens.colors.accentText ?? tokens.colors.accent, transform: `scale(${0.6 + 0.4 * p})`, textTransform: tokens.type.uppercase ? "uppercase" : "none" }}>
          {props.value}
        </div>
        {props.label ? (
          <div data-text-slot="stat-label" style={{ marginTop: Math.min(16, Math.round(cardH * 0.05)), fontFamily: tokens.fonts.body, fontWeight: 700, fontSize: labelSize, color: tokens.colors.ink, textAlign: "center", opacity: interpolate(p, [0.5, 1], [0, 1], { extrapolateLeft: "clamp" }) }}>
            {props.label}
          </div>
        ) : null}
      </div>
    </div>
  );
};

/** Step chip ("Next", "Then", "Finally" from the script) + icon + one keyword. */
export const Steps: React.FC<PartProps<{ chip: string; label?: string; icon?: string; at?: number }>> = ({ props, tokens, motion, box }) => {
  const { p, on } = useEntry(props.at, motion);
  const p2 = useEntry(props.at, motion, motion.stagger * 2).p;
  const card = Math.min(box.w * 0.86, 760);
  const h = Math.min(box.h * 0.8, 520);
  return (
    <div style={{ position: "absolute", left: box.x + (box.w - card) / 2, top: box.y + (box.h - h) / 2, width: card, height: h, opacity: on ? 1 : 0 }}>
      <div data-text-slot="step-chip" style={{ display: "inline-block", padding: "14px 30px", borderRadius: 999, background: tokens.colors.ink, color: tokens.colors.surface, fontFamily: tokens.fonts.mono, fontWeight: 700, fontSize: tokens.type.label, letterSpacing: 3, textTransform: "uppercase", transform: `translateX(${(1 - p) * 48}px)`, opacity: Math.min(1, p * 1.6), willChange: "transform" }}>
        {props.chip}
      </div>
      <div style={{ marginTop: 32, height: h - 120, borderRadius: tokens.radius, background: tokens.colors.surface, border: tokens.stroke > 0 ? `${tokens.stroke}px solid ${tokens.colors.ink}` : undefined, boxShadow: tokens.shadow, display: "flex", alignItems: "center", gap: 40, padding: "0 48px", transform: `translateY(${(1 - p2) * 70}px)`, opacity: Math.min(1, p2 * 1.5), willChange: "transform" }}>
        <div style={{ width: 170, height: 170, borderRadius: tokens.radius, background: tokens.colors.soft, display: "grid", placeItems: "center", flex: "none" }}>
          <Icon name={props.icon} size={96} color={tokens.colors.accent2} />
        </div>
        {props.label ? (
          <div data-text-slot="step-label" style={{ fontFamily: tokens.fonts.display, fontWeight: tokens.type.weight, fontSize: Math.min(96, tokens.type.headline), color: tokens.colors.ink, textTransform: tokens.type.uppercase ? "uppercase" : "none", letterSpacing: tokens.type.letterSpacing }}>
            {props.label}
          </div>
        ) : null}
      </div>
    </div>
  );
};

/** Items tick in on their spoken word. */
export const Checklist: React.FC<PartProps<{ items: { label: string; at?: number }[] }>> = ({ props, tokens, motion, box }) => {
  const items = props.items.slice(0, 5);
  const rowH = Math.min(150, (box.h - (items.length - 1) * 24) / items.length);
  return (
    <div style={{ position: "absolute", left: box.x, top: box.y, width: box.w }}>
      {items.map((it, i) => {
        const { p, on } = useEntry(it.at, motion);
        const tick = evolvePath(interpolate(p, [0.3, 1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }), "M 14 30 L 26 42 L 48 18");
        return (
          <div key={i} style={{ height: rowH, marginBottom: 24, borderRadius: tokens.radius * 0.8, background: tokens.colors.surface, border: tokens.stroke > 0 ? `${tokens.stroke}px solid ${tokens.colors.ink}` : undefined, boxShadow: tokens.shadow, display: "flex", alignItems: "center", gap: 32, padding: "0 36px", opacity: on ? Math.min(1, p * 1.5) : 0, transform: `translateX(${(1 - p) * 90}px)`, willChange: "transform" }}>
            <svg width={62} height={62} viewBox="0 0 62 62" style={{ flex: "none" }}>
              <circle cx={31} cy={31} r={28} fill={tokens.colors.accent} />
              <path d="M 14 30 L 26 42 L 48 18" fill="none" stroke={tokens.colors.surface} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={tick.strokeDasharray} strokeDashoffset={tick.strokeDashoffset} />
            </svg>
            <div data-text-slot="checklist-item" style={{ fontFamily: tokens.fonts.display, fontWeight: 700, fontSize: Math.min(rowH * 0.5, tokens.type.headline * 0.8), color: tokens.colors.ink, textTransform: tokens.type.uppercase ? "uppercase" : "none" }}>
              {it.label}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** Phone mock-up drawn in code with placeholder rows filling in. No text. */
export const Phone: React.FC<PartProps<{ at?: number }>> = ({ props, tokens, motion, box }) => {
  const { p, frame, start } = useEntry(props.at, motion);
  const h = Math.min(box.h * 0.96, 720);
  const w = h * 0.52;
  const rows = 4;
  return (
    <div style={{ position: "absolute", left: box.x + (box.w - w) / 2, top: box.y + (box.h - h) / 2, width: w, height: h, borderRadius: w * 0.16, background: tokens.colors.ink, padding: w * 0.04, boxShadow: tokens.shadow, transform: `translateY(${(1 - p) * 400}px)`, willChange: "transform" }}>
      <div style={{ width: "100%", height: "100%", borderRadius: w * 0.13, background: `linear-gradient(160deg, ${tokens.colors.accent2}, ${tokens.colors.soft})`, position: "relative", overflow: "hidden" }}>
        {Array.from({ length: rows }, (_, i) => {
          const rp = interpolate(frame, [start + 10 + i * 6, start + 22 + i * 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
          return <div key={i} style={{ position: "absolute", left: "9%", width: `${82 * rp}%`, top: `${14 + i * 20}%`, height: "14%", borderRadius: w * 0.05, background: "rgba(255,255,255,0.28)" }} />;
        })}
      </div>
    </div>
  );
};

/** Boxes connected by arrows that draw on (blueprint technical flow OR hand-drawn marker flow when stroke >= 4). */
export const Flow: React.FC<PartProps<{ nodes: { label: string; at?: number }[] }>> = ({ props, tokens, box }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nodes = props.nodes.slice(0, 4);
  const gap = 52;
  const topPad = 32;
  const bh = Math.min(144, (box.h - topPad - gap * (nodes.length - 1)) / nodes.length);
  const bw = Math.min(box.w * 0.8, 630);
  const x = box.x + (box.w - bw) / 2;
  const isMarker = tokens.stroke >= 4;
  return (
    <svg width={box.x + box.w} height={box.y + box.h} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      {nodes.map((n, i) => {
        const y = box.y + topPad + i * (bh + gap);
        const s = Math.round((n.at ?? i * 0.5) * fps);
        const d = interpolate(frame, [s, s + 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
        const { path } = makeRect({ width: bw, height: bh, cornerRadius: isMarker ? 22 : 6 });
        const ev = evolvePath(d, path);
        const arrow = `M ${x + bw / 2} ${y + bh + 8} L ${x + bw / 2} ${y + bh + gap - 8}`;
        const next = nodes[i + 1];
        const ad = next ? interpolate(frame, [Math.round((next.at ?? (i + 1) * 0.5) * fps) - 8, Math.round((next.at ?? (i + 1) * 0.5) * fps)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
        const aev = evolvePath(ad, arrow);
        // Hand-drawn red marker oval around the pain/focal node (if last node is negative like "still stuck", circle it in red; else circle middle node)
        const negNode = /\b(stuck|problem|fail|slow|lost|error|zero|never|not)\b/i.test(n.label);
        const anyNeg = nodes.some((x) => /\b(stuck|problem|fail|slow|lost|error|zero|never|not)\b/i.test(x.label));
        const shouldCircle = isMarker && (anyNeg ? negNode : i === 1);
        const loopPath = `M ${x - 24} ${y + bh / 2} C ${x - 18} ${y - 24}, ${x + bw + 18} ${y - 20}, ${x + bw + 24} ${y + bh / 2} C ${x + bw + 20} ${y + bh + 22}, ${x - 16} ${y + bh + 20}, ${x - 18} ${y + bh / 2 - 8}`;
        const loopEv = shouldCircle ? evolvePath(d, loopPath) : null;
        const isBlueprintWarn = !isMarker && negNode;
        const boxStroke = isBlueprintWarn ? "#FFB8B8" : tokens.colors.ink;
        const labelColor = isMarker ? (negNode ? tokens.colors.accentText ?? tokens.colors.accent : i === 2 ? tokens.colors.accent2 : tokens.colors.ink) : isBlueprintWarn ? "#FFB8B8" : tokens.colors.ink;
        return (
          <g key={i}>
            {isMarker && d > 0 ? <rect x={x + 6} y={y + 6} width={bw} height={bh} rx={22} fill={tokens.colors.ink} opacity={0.9 * d} /> : null}
            {d > 0 ? <path transform={`translate(${x} ${y})`} d={path} fill={isMarker ? tokens.colors.surface : isBlueprintWarn ? "rgba(255,184,184,0.08)" : "none"} stroke={boxStroke} strokeWidth={isMarker ? 5 : 4} strokeDasharray={isBlueprintWarn && d >= 0.99 ? "10 8" : ev.strokeDasharray} strokeDashoffset={isBlueprintWarn && d >= 0.99 ? 0 : ev.strokeDashoffset} /> : null}
            {loopEv && d > 0.2 ? <path d={loopPath} fill="none" stroke={tokens.colors.accent} strokeWidth={5} strokeLinecap="round" strokeDasharray={loopEv.strokeDasharray} strokeDashoffset={loopEv.strokeDashoffset} /> : null}
            <text
              data-text-slot="flow-label"
              x={x + bw / 2}
              y={y + bh / 2}
              textAnchor="middle"
              dominantBaseline="central"
              fill={labelColor}
              opacity={interpolate(d, [0.5, 1], [0, 1], { extrapolateLeft: "clamp" })}
              style={{
                fontFamily: isMarker ? `${tokens.fonts.display}, sans-serif` : tokens.fonts.mono,
                fontWeight: isMarker ? 700 : 600,
                fontSize: Math.min(isMarker ? 48 : 42, bh * 0.36),
                letterSpacing: isMarker ? 0 : 3,
                textTransform: isMarker ? "none" : "uppercase",
              }}
            >
              {n.label}
            </text>
            {next && ad > 0 ? (
              <g>
                <path d={arrow} stroke={tokens.colors.ink} strokeWidth={isMarker ? 5 : 4} fill="none" strokeDasharray={aev.strokeDasharray} strokeDashoffset={aev.strokeDashoffset} />
                {ad > 0.75 ? <path d={`M ${x + bw / 2 - 12} ${y + bh + gap - 22} L ${x + bw / 2} ${y + bh + gap - 8} L ${x + bw / 2 + 12} ${y + bh + gap - 22}`} stroke={tokens.colors.ink} strokeWidth={isMarker ? 5 : 4} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null}
              </g>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
};

/** A generated illustration (no text) that pops in and floats; rendered only once the assets stage resolved `src`. */
export const HeroImage: React.FC<PartProps<{ src?: string; at?: number }>> = ({ props, motion, box }) => {
  const { p, on, frame } = useEntry(props.at, motion);
  if (!props.src) return null;
  const size = Math.min(box.w, box.h) * 0.95;
  const float = Math.sin(frame / 22) * 8;
  return (
    <div style={{ position: "absolute", left: box.x + (box.w - size) / 2, top: box.y + (box.h - size) / 2, width: size, height: size, opacity: on ? Math.min(1, p * 1.4) : 0, transform: `translateY(${(1 - p) * 80 + float}px) scale(${0.85 + 0.15 * p})`, willChange: "transform" }}>
      <Img src={staticFile(props.src)} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
    </div>
  );
};

export const CORE_PARTS: Record<string, React.FC<PartProps<never>>> = {
  "icon-cards": IconCards as React.FC<PartProps<never>>,
  stat: Stat as React.FC<PartProps<never>>,
  steps: Steps as React.FC<PartProps<never>>,
  checklist: Checklist as React.FC<PartProps<never>>,
  phone: Phone as React.FC<PartProps<never>>,
  flow: Flow as React.FC<PartProps<never>>,
  "hero-image": HeroImage as React.FC<PartProps<never>>,
  media: MediaPart as React.FC<PartProps<never>>,
  ...EXTRA_PARTS,
  ...SHORTS_PARTS,
  ...THREE_D_PART_MAP,
  ...CHARACTER_PARTS,
  ...PRESENTER_PARTS,
  ...SECTION_A_PARTS,
};
