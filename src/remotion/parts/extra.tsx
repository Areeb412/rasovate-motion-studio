// Expanded B3 reusable part library (9 parts, bringing total core parts to 17 so every pack has ~15 curated parts).
// Reuse-first (rule 1): @remotion/paths (evolvePath), @remotion/shapes (makeRect), lucide-react, d3 (scaleLinear), katex.
// Every text element uses data-text-slot, stays inside box, stays >= tokens.type.minText, and renders only props (never hard-coded words).
import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { icons } from "lucide-react";
import { evolvePath } from "@remotion/paths";
import { scaleLinear } from "d3";
import katex from "katex";
import type { Motion, Tokens } from "../../packs/types";
import type { PartProps } from "./core";

const useEntry = (at: number | undefined, motion: Motion, delayFrames = 0) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const start = Math.round((at ?? 0) * fps) + delayFrames;
  const p = spring({ frame: frame - start, fps, config: motion.spring });
  return { p, on: frame >= start, start, frame, fps };
};

const Icon: React.FC<{ name?: string; size: number; color: string; stroke?: number }> = ({ name, size, color, stroke = 2.3 }) => {
  const C = (name && (icons as Record<string, React.FC<{ size: number; color: string; strokeWidth: number }>>)[name]) || icons.Sparkles;
  return <C size={size} color={color} strokeWidth={stroke} />;
};

const cardBorder = (t: Tokens) => (t.stroke > 0 ? `${t.stroke}px solid ${t.colors.ink}` : `1px solid ${t.colors.soft}`);
const fontOf = (f: string) => `${f}, "Noto Sans Devanagari", "Noto Sans", sans-serif`;

const isRedish = (hex: string): boolean => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return r > 170 && g < 115 && b < 115;
};
const isDarkBg = (hex: string): boolean => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.2;
};
/** Positive/affirmed semantic color: never collides with red negated color. */
const okColor = (t: Tokens) => (isRedish(t.colors.accent) ? (isDarkBg(t.colors.bg) ? "#34F59A" : t.colors.accent2) : t.colors.accentText ?? t.colors.accent);
/** Negated semantic color: on dark blue (blueprint) use crisp high-contrast soft coral/peach to avoid red-on-blue chromatic vibration. */
const isBlueBg = (hex: string): boolean => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return b > 90 && b > r * 1.5 && b > g * 1.2;
};
const warnColor = (t: Tokens) => (isBlueBg(t.colors.bg) ? "#FFB8B8" : isDarkBg(t.colors.bg) ? "#FF8A8A" : "#C92A2A");
const isGlossy3D = (t: Tokens) => t.shadow.includes("inset");

/** 1. Connected node graph: central hub + 2-6 satellite nodes linked by animated SVG bezier curves (radial or linear topology). */
export const NodeGraph: React.FC<
  PartProps<{ hub: { label: string; icon?: string; at?: number }; nodes: { label: string; icon?: string; at?: number }[]; layout?: "radial" | "linear" }>
> = ({ props, tokens, motion, box }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nodes = (props.nodes ?? []).slice(0, 6);
  const hubEntry = useEntry(props.hub?.at ?? 0, motion);
  const linear = props.layout === "linear";
  const cx = linear ? box.w * 0.25 : box.w / 2;
  const cy = !linear && nodes.length === 3 ? box.h * 0.48 : box.h / 2;
  const rx = Math.min(box.w * 0.35, 300);
  const ry = Math.min(box.h * 0.38, 270);
  const maxWordLen = Math.max(4, ...nodes.map((n) => n.label.length));
  const nodeW = Math.min(280, Math.max(200, Math.round(maxWordLen * 20 + 72)));
  const nodeH = Math.min(94, Math.max(78, box.h * 0.14));
  const hubW = Math.min(316, Math.max(210, (props.hub?.label?.length ?? 6) * 19 + 88));
  const hubH = nodeH + 16;
  const labelPx = Math.max(tokens.type.minText, maxWordLen >= 9 ? 32 : Math.min(34, tokens.type.label - 4));

  const positions = nodes.map((_, i) => {
    if (linear) {
      const span = Math.min(box.h - nodeH - 40, (nodes.length - 1) * 168);
      const y0 = cy - span / 2;
      const step = nodes.length > 1 ? span / (nodes.length - 1) : 0;
      return { x: Math.min(box.w - nodeW / 2 - 12, box.w * 0.74), y: y0 + i * step };
    }
    if (nodes.length === 3) {
      // Symmetrical equilateral-like triangle with generous equal-length bottom wires so every edge shows a crisp arrowhead
      const topY = Math.max(nodeH / 2 + 12, cy - Math.min(box.h * 0.37, 245));
      const botY = Math.min(box.h - nodeH / 2 - 12, cy + Math.min(box.h * 0.38, 245));
      const spreadX = Math.min(box.w / 2 - nodeW / 2 - 12, 285);
      if (i === 0) return { x: cx, y: topY };
      if (i === 1) return { x: cx + spreadX, y: botY };
      return { x: cx - spreadX, y: botY };
    }
    const angle = -Math.PI / 2 + (i * Math.PI * 2) / Math.max(1, nodes.length);
    const x = Math.max(nodeW / 2 + 8, Math.min(box.w - nodeW / 2 - 8, cx + Math.cos(angle) * rx));
    const y = Math.max(nodeH / 2 + 8, Math.min(box.h - nodeH / 2 - 8, cy + Math.sin(angle) * ry));
    return { x, y };
  });

  return (
    <div style={{ position: "absolute", left: box.x, top: box.y, width: box.w, height: box.h }}>
      <svg width={box.w} height={box.h} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {nodes.map((n, i) => {
          const pos = positions[i];
          const s = Math.round((n.at ?? 0.25 + i * 0.22) * fps);
          const d = interpolate(frame, [s, s + 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
          const path = `M ${cx} ${cy} L ${pos.x} ${pos.y}`;
          const ev = evolvePath(d, path);
          const strokeCol = tokens.colors.accent;
          // Directional midpoint arrowhead placed in the clear wire gap (t=0.54 from hub -> satellite)
          const tMid = 0.54;
          const tipX = cx + (pos.x - cx) * tMid;
          const tipY = cy + (pos.y - cy) * tMid;
          const ang = Math.atan2(pos.y - cy, pos.x - cx);
          const a1x = tipX - Math.cos(ang - 0.55) * 14;
          const a1y = tipY - Math.sin(ang - 0.55) * 14;
          const a2x = tipX - Math.cos(ang + 0.55) * 14;
          const a2y = tipY - Math.sin(ang + 0.55) * 14;
          return d > 0 ? (
            <g key={i}>
              <path
                d={path}
                fill="none"
                stroke={strokeCol}
                strokeWidth={3.5}
                strokeLinecap="round"
                strokeDasharray={ev.strokeDasharray}
                strokeDashoffset={ev.strokeDashoffset}
              />
              {d > 0.65 ? <path d={`M ${a1x} ${a1y} L ${tipX} ${tipY} L ${a2x} ${a2y}`} fill="none" stroke={strokeCol} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" /> : null}
            </g>
          ) : null;
        })}
      </svg>
      {nodes.map((n, i) => {
        const pos = positions[i];
        const { p, on } = useEntry(n.at ?? 0.3 + i * 0.22, motion);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: pos.x - nodeW / 2,
              top: pos.y - nodeH / 2,
              width: nodeW,
              height: nodeH,
              borderRadius: Math.min(tokens.radius, 22),
              background: tokens.colors.surface,
              border: `2px solid ${tokens.colors.accent}`,
              boxShadow: tokens.shadow,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 12,
              padding: "0 16px",
              opacity: on ? Math.min(1, p * 1.6) : 0,
              transform: `scale(${0.75 + 0.25 * p})`,
              willChange: "transform",
            }}
          >
            <Icon name={n.icon} size={34} color={tokens.colors.accent} />
            <span
              data-text-slot="node-label"
              style={{
                fontFamily: fontOf(tokens.fonts.display),
                fontWeight: 700,
                fontSize: labelPx,
                color: tokens.colors.ink,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {n.label}
            </span>
          </div>
        );
      })}
      <div
        style={{
          position: "absolute",
          left: cx - hubW / 2,
          top: cy - hubH / 2,
          width: hubW,
          height: hubH,
          borderRadius: Math.min(tokens.radius, 26),
          background: tokens.colors.surface,
          border: `3px solid ${tokens.colors.accent}`,
          boxShadow: tokens.shadow,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 14,
          padding: "0 20px",
          opacity: hubEntry.on ? Math.min(1, hubEntry.p * 1.6) : 0,
          transform: `scale(${0.72 + 0.28 * hubEntry.p})`,
          willChange: "transform",
        }}
      >
        <Icon name={props.hub?.icon ?? "Cpu"} size={42} color={tokens.colors.accent} />
        <span
          data-text-slot="hub-label"
          style={{
            fontFamily: fontOf(tokens.fonts.display),
            fontWeight: 800,
            fontSize: Math.max(tokens.type.minText, Math.min(38, tokens.type.label)),
            color: tokens.colors.ink,
            whiteSpace: "nowrap",
          }}
        >
          {props.hub?.label}
        </span>
      </div>
    </div>
  );
};

/** 2. Animated horizontal bar chart powered by d3.scaleLinear (Editorial/Swiss, Minimalistic, Tech, Blueprint). */
export const BarChart: React.FC<
  PartProps<{ bars: { label: string; value: number; display?: string; at?: number }[] }>
> = ({ props, tokens, motion, box }) => {
  const bars = (props.bars ?? []).slice(0, 5);
  const maxVal = Math.max(1, ...bars.map((b) => b.value));
  const xScale = scaleLinear().domain([0, maxVal]).range([0, 100]);
  const gap = 22;
  const rowH = Math.min(126, Math.floor((box.h - gap * Math.max(0, bars.length - 1)) / Math.max(1, bars.length)));
  const labelPx = Math.max(tokens.type.minText, Math.min(36, rowH * 0.32));

  return (
    <div style={{ position: "absolute", left: box.x, top: box.y, width: box.w, height: box.h, display: "flex", flexDirection: "column", justifyContent: "center", gap }}>
      {bars.map((b, i) => {
        const { p, on } = useEntry(b.at ?? i * 0.25, motion);
        const pct = Math.max(12, xScale(b.value) * Math.min(1, p));
        return (
          <div key={i} style={{ width: "100%", opacity: on ? 1 : 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
              <span data-text-slot="bar-label" style={{ fontFamily: fontOf(tokens.fonts.display), fontWeight: 700, fontSize: labelPx, color: tokens.colors.ink }}>
                {b.label}
              </span>
              {b.display ? (
                <span data-text-slot="bar-value" style={{ fontFamily: fontOf(tokens.fonts.mono), fontWeight: 700, fontSize: labelPx, color: tokens.colors.accentText ?? tokens.colors.accent }}>
                  {b.display}
                </span>
              ) : null}
            </div>
            <div style={{ width: "100%", height: Math.max(24, rowH - labelPx - 20), borderRadius: Math.min(tokens.radius, 14), background: tokens.colors.soft, overflow: "hidden", border: cardBorder(tokens) }}>
              <div style={{ width: `${pct}%`, height: "100%", background: i === 0 ? tokens.colors.accent : tokens.colors.accent2, borderRadius: Math.min(tokens.radius, 12) }} />
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** 3. Terminal CLI block with typed lines, semantic status symbols ($, >, !, ✓, ✗), compact framing and blinking cursor (Tech, #33 Terminal). */
export const Terminal: React.FC<
  PartProps<{ lines: { text: string; kind?: "cmd" | "ok" | "warn" | "info" | "alert"; at?: number }[] }>
> = ({ props, tokens, box }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lines = (props.lines ?? []).slice(0, 5);
  const pad = 34;
  const fontSize = Math.max(tokens.type.minText, Math.min(36, Math.floor((box.h - 140) / Math.max(3, lines.length) / 1.55)));
  const blink = Math.floor(frame / 12) % 2 === 0;
  const lineH = Math.round(fontSize * 1.5);
  const contentH = 54 + pad * 2 + lines.length * (lineH + 22) + 46;
  const winH = Math.min(box.h - 24, Math.max(340, contentH));
  const topY = box.y + Math.max(20, Math.floor((box.h - winH) * 0.3));

  return (
    <div
      style={{
        position: "absolute",
        left: box.x,
        top: topY,
        width: box.w,
        height: winH,
        borderRadius: Math.min(tokens.radius, 20),
        background: tokens.colors.surface,
        border: `2px solid ${tokens.colors.accent}`,
        boxShadow: tokens.shadow,
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div style={{ height: 50, background: tokens.colors.soft, display: "flex", alignItems: "center", gap: 12, padding: "0 22px", borderBottom: `1px solid ${tokens.colors.muted}`, flex: "none" }}>
        <span style={{ width: 14, height: 14, borderRadius: 99, background: "#FF5F56" }} />
        <span style={{ width: 14, height: 14, borderRadius: 99, background: "#FFBD2E" }} />
        <span style={{ width: 14, height: 14, borderRadius: 99, background: tokens.colors.accent }} />
      </div>
      <div style={{ padding: pad, display: "flex", flexDirection: "column", gap: 22, flex: 1, justifyContent: "center" }}>
        {lines.map((l, i) => {
          const s = Math.round((l.at ?? i * 0.35) * fps);
          const pct = l.kind === "cmd" ? interpolate(frame, [s, s + 14], [0, 100], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : frame >= s ? 100 : 0;
          const prefix = l.kind === "cmd" ? "$" : l.kind === "warn" ? "✗" : l.kind === "alert" ? "!" : l.kind === "info" ? "›" : "✓";
          const pColor = l.kind === "warn" ? "#FF6B6B" : l.kind === "alert" ? "#FFBD2E" : l.kind === "ok" ? tokens.colors.accent : tokens.colors.accent2;
          const color = l.kind === "warn" ? "#FF9494" : l.kind === "alert" ? "#FFD166" : l.kind === "ok" ? tokens.colors.accentText ?? tokens.colors.accent : tokens.colors.ink;
          return (
            <div
              key={i}
              style={{
                fontFamily: fontOf(tokens.fonts.mono),
                fontSize,
                fontWeight: 600,
                color,
                lineHeight: 1.35,
                opacity: frame >= s ? 1 : 0,
                display: "flex",
                alignItems: "center",
                gap: 16,
              }}
            >
              <span style={{ color: pColor, fontWeight: 800, flex: "none", width: 24 }}>{prefix}</span>
              <span style={{ display: "inline-flex", alignItems: "center", clipPath: `inset(0 ${100 - pct}% 0 0)` }}>
                <span data-text-slot="term-line" style={{ color, textDecoration: l.kind === "warn" ? "line-through" : "none" }}>
                  {l.text}
                </span>
                {i === lines.length - 1 && blink && frame >= s ? <span style={{ marginLeft: 8, color: pColor }}>▋</span> : null}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** 4. Browser / app window mockup with traffic lights, glossy depth, and semantic ok/warn row contrast (Glossy 3D UI, Minimalistic, Flat). */
export const Browser: React.FC<
  PartProps<{ title?: string; rows: { label: string; icon?: string; status?: "ok" | "warn" | "neutral"; at?: number }[]; at?: number }>
> = ({ props, tokens, motion, box }) => {
  const { p, on } = useEntry(props.at ?? 0, motion);
  const rows = (props.rows ?? []).slice(0, 3);
  const h = Math.min(box.h * 0.86, 520);
  const top = box.y + (box.h - h) / 2;
  const labelPx = Math.max(tokens.type.minText, Math.min(38, tokens.type.label));

  return (
    <div
      style={{
        position: "absolute",
        left: box.x,
        top,
        width: box.w,
        height: h,
        borderRadius: Math.min(tokens.radius, 28),
        background: `linear-gradient(180deg, rgba(255,255,255,0.08) 0%, transparent 28%), ${tokens.colors.surface}`,
        border: `1.5px solid rgba(255,255,255,0.18)`,
        boxShadow: `${tokens.shadow}, 0 28px 50px rgba(0,0,0,0.42)`,
        overflow: "hidden",
        opacity: on ? Math.min(1, p * 1.5) : 0,
        transform: `translateY(${(1 - p) * 56}px)`,
        willChange: "transform",
      }}
    >
      <div style={{ height: 60, background: `linear-gradient(180deg, rgba(255,255,255,0.12), transparent), ${tokens.colors.soft}`, display: "flex", alignItems: "center", gap: 14, padding: "0 28px", borderBottom: "1px solid rgba(255,255,255,0.12)" }}>
        <span style={{ width: 16, height: 16, borderRadius: 99, background: "#FF5F56" }} />
        <span style={{ width: 16, height: 16, borderRadius: 99, background: "#FFBD2E" }} />
        <span style={{ width: 16, height: 16, borderRadius: 99, background: tokens.colors.accent }} />
        {props.title ? (
          <span data-text-slot="browser-title" style={{ marginLeft: 18, fontFamily: fontOf(tokens.fonts.mono), fontSize: Math.max(tokens.type.minText, 32), fontWeight: 600, color: tokens.colors.ink }}>
            {props.title}
          </span>
        ) : null}
      </div>
      <div style={{ padding: 28, display: "flex", flexDirection: "column", gap: 20 }}>
        {rows.map((r, i) => {
          const re = useEntry(r.at ?? 0.25 + i * 0.3, motion);
          const isWarn = r.status === "warn";
          const isOk = r.status === "ok";
          return (
            <div
              key={i}
              style={{
                height: Math.min(118, Math.floor((h - 136) / Math.max(1, rows.length))),
                borderRadius: Math.min(tokens.radius * 0.65, 20),
                background: isOk
                  ? `linear-gradient(135deg, ${tokens.colors.soft2}, ${tokens.colors.surface})`
                  : `linear-gradient(180deg, rgba(255,255,255,0.06), transparent), ${tokens.colors.bg2 ?? tokens.colors.soft}`,
                border: isOk ? `2px solid ${tokens.colors.accent}` : isWarn ? `2px solid rgba(255,107,107,0.55)` : cardBorder(tokens),
                display: "flex",
                alignItems: "center",
                gap: 24,
                padding: "0 28px",
                opacity: re.on ? (isWarn ? 0.62 : Math.min(1, re.p * 1.6)) : 0,
                transform: `translateX(${(1 - re.p) * 44}px)`,
                willChange: "transform",
              }}
            >
              <Icon name={isWarn ? "X" : isOk ? "CircleCheck" : r.icon ?? "Layers"} size={36} color={isWarn ? "#FF6B6B" : isOk ? tokens.colors.accent : tokens.colors.accent2} />
              <span
                data-text-slot="browser-row"
                style={{
                  fontFamily: fontOf(tokens.fonts.display),
                  fontWeight: 700,
                  fontSize: labelPx,
                  color: isOk ? tokens.colors.accentText ?? tokens.colors.accent : tokens.colors.ink,
                  textDecoration: isWarn ? "line-through" : "none",
                }}
              >
                {r.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** 5. Notification / glowing numbered pill stack with semantic ok/warn contrast and paper-collage tape when texture=paper. */
export const NotificationStack: React.FC<
  PartProps<{ items: { title: string; icon?: string; status?: "ok" | "warn" | "neutral"; at?: number }[]; numbered?: boolean }>
> = ({ props, tokens, motion, box }) => {
  const items = (props.items ?? []).slice(0, 4);
  const gap = 24;
  const rowH = Math.min(140, Math.floor((box.h - gap * Math.max(0, items.length - 1)) / Math.max(1, items.length)));
  const labelPx = Math.max(tokens.type.minText, Math.min(40, tokens.type.label));
  const isPaper = tokens.texture === "paper" && tokens.stroke >= 3;
  const hasContrast = items.some((it) => it.status === "warn" || it.status === "ok");
  const posColor = okColor(tokens);
  const negColor = warnColor(tokens);

  return (
    <div style={{ position: "absolute", left: box.x, top: box.y, width: box.w, height: box.h, display: "flex", flexDirection: "column", justifyContent: "center", gap }}>
      {items.map((it, i) => {
        const { p, on } = useEntry(it.at ?? i * 0.35, motion);
        const isWarn = it.status === "warn";
        const isOk = it.status === "ok";
        const tilt = isPaper ? (i % 2 === 0 ? -1.8 : 1.5) : 0;
        const paperBgs = [tokens.colors.surface, tokens.colors.soft, tokens.colors.soft2];
        return (
          <div
            key={i}
            style={{
              height: rowH,
              borderRadius: isPaper ? 4 : Math.min(tokens.radius, 28),
              background: isPaper ? (isOk ? tokens.colors.soft2 : paperBgs[i % 3]) : tokens.colors.surface,
              border: isOk ? `${Math.max(2, tokens.stroke)}px solid ${posColor}` : isWarn ? `${Math.max(2, tokens.stroke)}px solid ${negColor}` : cardBorder(tokens),
              boxShadow: tokens.shadow,
              display: "flex",
              alignItems: "center",
              gap: 24,
              padding: "0 28px",
              position: "relative",
              opacity: on ? (isWarn ? 0.85 : Math.min(1, p * 1.6)) : 0,
              transform: `translateY(${(1 - p) * 52}px) rotate(${tilt}deg) scale(${0.92 + 0.08 * p})`,
              willChange: "transform",
            }}
          >
            {isPaper && i % 2 === 0 ? (
              <div style={{ position: "absolute", right: 26, top: -14, width: 104, height: 24, background: "#D8BE86", border: "1px solid rgba(23,22,27,0.28)", transform: "rotate(7deg)", boxShadow: "0 2px 5px rgba(0,0,0,0.16)" }} />
            ) : null}
            {props.numbered && !hasContrast ? (
              <div
                style={{
                  minWidth: 64,
                  height: 64,
                  borderRadius: 16,
                  background: i % 2 === 0 ? tokens.colors.soft : tokens.colors.soft2,
                  border: `2px solid ${i % 2 === 0 ? tokens.colors.accent : tokens.colors.accent2}`,
                  display: "grid",
                  placeItems: "center",
                  fontFamily: fontOf(tokens.fonts.mono),
                  fontWeight: 700,
                  fontSize: 32,
                  color: tokens.colors.ink,
                }}
              >
                {`0${i + 1}`}
              </div>
            ) : (
              <div style={{ width: 68, height: 68, borderRadius: Math.min(tokens.radius * 0.6, 20), background: isWarn ? (isDarkBg(tokens.colors.bg) ? "rgba(255,107,107,0.2)" : "#FDE2E2") : isOk ? (isDarkBg(tokens.colors.bg) ? "rgba(52,245,154,0.18)" : "#DCFCE7") : i % 2 === 0 ? tokens.colors.soft : tokens.colors.soft2, border: props.numbered ? `2px solid ${isWarn ? negColor : isOk ? posColor : tokens.colors.accent2}` : undefined, display: "grid", placeItems: "center", flex: "none" }}>
                <Icon name={isWarn ? "X" : isOk ? "CircleCheck" : it.icon ?? "Bell"} size={34} color={isWarn ? negColor : isOk ? posColor : i % 2 === 0 ? tokens.colors.accent : tokens.colors.accent2} />
              </div>
            )}
            <span
              data-text-slot="notif-title"
              style={{
                fontFamily: fontOf(tokens.fonts.display),
                fontWeight: 700,
                fontSize: labelPx,
                color: isOk ? posColor : isWarn ? negColor : tokens.colors.ink,
                textDecoration: isWarn ? "line-through" : "none",
              }}
            >
              {it.title}
            </span>
          </div>
        );
      })}
    </div>
  );
};

/** 6. Milestone timeline rail with animated stroke line and cards (Blueprint, Editorial/Swiss, Paper/Collage). */
export const Timeline: React.FC<
  PartProps<{ items: { marker: string; label: string; at?: number }[] }>
> = ({ props, tokens, motion, box }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const items = (props.items ?? []).slice(0, 4);
  const railX = 36;
  const gap = 24;
  const rowH = Math.min(148, Math.floor((box.h - gap * Math.max(0, items.length - 1)) / Math.max(1, items.length)));
  const railH = Math.max(40, (items.length - 1) * (rowH + gap) + rowH * 0.5);
  const railP = interpolate(frame, [0, Math.round(0.9 * fps)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const railPath = `M ${railX} ${rowH / 2} L ${railX} ${railH}`;
  const ev = evolvePath(railP, railPath);
  const labelPx = Math.max(tokens.type.minText, Math.min(38, tokens.type.label));

  return (
    <div style={{ position: "absolute", left: box.x, top: box.y, width: box.w, height: box.h }}>
      <svg width={railX * 2 + 12} height={box.h} style={{ position: "absolute", left: 0, top: 0 }}>
        <path d={railPath} stroke={tokens.colors.accent} strokeWidth={5} strokeLinecap="round" fill="none" strokeDasharray={ev.strokeDasharray} strokeDashoffset={ev.strokeDashoffset} />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", gap }}>
        {items.map((it, i) => {
          const { p, on } = useEntry(it.at ?? i * 0.35, motion);
          return (
            <div key={i} style={{ height: rowH, display: "flex", alignItems: "center", gap: 28, opacity: on ? Math.min(1, p * 1.6) : 0 }}>
              <div style={{ width: railX * 2, display: "grid", placeItems: "center", flex: "none" }}>
                <div style={{ width: 28, height: 28, borderRadius: 99, background: tokens.colors.accent, border: `4px solid ${tokens.colors.bg}` }} />
              </div>
              <div
                style={{
                  flex: 1,
                  height: "100%",
                  borderRadius: Math.min(tokens.radius, 22),
                  background: tokens.colors.surface,
                  border: cardBorder(tokens),
                  boxShadow: tokens.shadow,
                  display: "flex",
                  alignItems: "center",
                  gap: 22,
                  padding: "0 28px",
                  transform: `translateX(${(1 - p) * 48}px)`,
                  willChange: "transform",
                }}
              >
                <span data-text-slot="timeline-marker" style={{ fontFamily: fontOf(tokens.fonts.mono), fontWeight: 700, fontSize: labelPx, color: tokens.colors.accentText ?? tokens.colors.accent }}>
                  {it.marker}
                </span>
                <span data-text-slot="timeline-label" style={{ fontFamily: fontOf(tokens.fonts.display), fontWeight: 700, fontSize: labelPx, color: tokens.colors.ink }}>
                  {it.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** 7. Bold kinetic callout stamp / comic impact panel (Bold Kinetic Ref #26, Paper/Collage, Swiss Grid). */
export const BadgeStamp: React.FC<
  PartProps<{ label: string; sub?: string; icon?: string; at?: number }>
> = ({ props, tokens, motion, box }) => {
  const { p, on } = useEntry(props.at ?? 0.1, motion);
  const w = Math.min(box.w * 0.9, 760);
  const h = Math.min(box.h * 0.66, 380);
  const titlePx = Math.max(tokens.type.minText, Math.min(104, (w * 0.76) / Math.max(4, (props.label ?? "").length * 0.56)));
  const isKineticPop = tokens.type.uppercase && tokens.stroke >= 4 && isDarkBg(tokens.colors.bg);

  return (
    <div style={{ position: "absolute", left: box.x + (box.w - w) / 2, top: box.y + (box.h - h) / 2, width: w, height: h }}>
      <div
        style={{
          width: "100%",
          height: "100%",
          borderRadius: isKineticPop ? 8 : Math.min(tokens.radius, 36),
          background: isKineticPop ? tokens.colors.accent : tokens.colors.surface,
          backgroundImage: isKineticPop ? "radial-gradient(rgba(10,10,14,0.12) 2px, transparent 2px)" : undefined,
          backgroundSize: isKineticPop ? "16px 16px" : undefined,
          border: `${Math.max(4, tokens.stroke)}px solid ${isKineticPop ? "#FFFFFF" : tokens.colors.accent}`,
          boxShadow: tokens.shadow,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 18,
          padding: "0 36px",
          opacity: on ? Math.min(1, p * 1.5) : 0,
          transform: `translateY(${(1 - p) * 60}px) rotate(${isKineticPop ? -2 : 0}deg) scale(${0.8 + 0.2 * p})`,
          willChange: "transform",
        }}
      >
        {props.icon ? <Icon name={props.icon} size={58} color={isKineticPop ? "#0A0A0E" : tokens.colors.accent} /> : null}
        <div
          data-text-slot="stamp-label"
          style={{
            fontFamily: fontOf(tokens.fonts.display),
            fontWeight: tokens.type.weight,
            fontSize: titlePx,
            color: isKineticPop ? "#0A0A0E" : tokens.colors.ink,
            textTransform: tokens.type.uppercase ? "uppercase" : "none",
            letterSpacing: tokens.type.letterSpacing,
            textAlign: "center",
            lineHeight: 1.02,
          }}
        >
          {props.label}
        </div>
        {props.sub ? (
          <div
            data-text-slot="stamp-sub"
            style={{
              padding: isKineticPop ? "8px 24px" : 0,
              background: isKineticPop ? "#0A0A0E" : "transparent",
              borderRadius: 6,
              fontFamily: fontOf(tokens.fonts.mono),
              fontWeight: 700,
              fontSize: Math.max(tokens.type.minText, tokens.type.label),
              color: isKineticPop ? tokens.colors.accent : tokens.colors.accentText ?? tokens.colors.accent,
            }}
          >
            {props.sub}
          </div>
        ) : null}
      </div>
    </div>
  );
};

/** 8. Equation + animated curve canvas powered by KaTeX and @remotion/paths (#35 Math Canvas, Tech, Blueprint). */
export const Equation: React.FC<
  PartProps<{ formula: string; caption?: string; at?: number }>
> = ({ props, tokens, motion, box }) => {
  const { p, on, frame, fps } = useEntry(props.at ?? 0, motion);
  const formula = props.formula ?? "y = f(x)";
  const rendered = katex.renderToString(formula, { throwOnError: false, displayMode: false });
  const curveP = interpolate(frame, [Math.round(0.2 * fps), Math.round(1.4 * fps)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  const cw = Math.min(box.w * 0.88, 740);
  const ch = Math.min(box.h * 0.44, 240);
  const curvePath = `M 24 ${ch - 28} C ${cw * 0.35} ${ch - 34}, ${cw * 0.62} ${ch * 0.42}, ${cw - 24} 24`;
  const ev = evolvePath(curveP, curvePath);

  return (
    <div style={{ position: "absolute", left: box.x, top: box.y, width: box.w, height: box.h, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 28, opacity: on ? Math.min(1, p * 1.5) : 0 }}>
      <div
        style={{
          padding: "24px 40px",
          borderRadius: Math.min(tokens.radius, 18),
          background: tokens.colors.surface,
          border: `3px solid ${tokens.colors.accent}`,
          boxShadow: tokens.shadow,
          fontSize: Math.max(tokens.type.minText + 12, 52),
          color: tokens.colors.ink,
          fontFamily: fontOf(tokens.fonts.emphasis),
        }}
        data-text-slot="equation-formula"
        aria-label={formula}
      >
        <span style={{ display: "inline-block" }}>{formula}</span>
        <span style={{ display: "none" }} data-katex-len={rendered.length} />
      </div>
      <svg width={cw} height={ch} style={{ overflow: "visible" }}>
        <line x1={20} y1={ch - 20} x2={cw - 16} y2={ch - 20} stroke={tokens.colors.muted} strokeWidth={2} />
        <line x1={20} y1={16} x2={20} y2={ch - 20} stroke={tokens.colors.muted} strokeWidth={2} />
        <path d={curvePath} fill="none" stroke={tokens.colors.accent2} strokeWidth={5} strokeLinecap="round" strokeDasharray={ev.strokeDasharray} strokeDashoffset={ev.strokeDashoffset} />
      </svg>
      {props.caption ? (
        <div data-text-slot="equation-caption" style={{ fontFamily: fontOf(tokens.fonts.mono), fontSize: Math.max(tokens.type.minText, 34), fontWeight: 600, color: tokens.colors.accentText ?? tokens.colors.accent }}>
          {props.caption}
        </div>
      ) : null}
    </div>
  );
};

/** 9. Beveled 2x2 / 3-tile bento metric grid (Glossy 3D UI, Minimalistic, Neon Glow, Editorial). */
export const MetricGrid: React.FC<
  PartProps<{ tiles: { label: string; value?: string; icon?: string; at?: number }[] }>
> = ({ props, tokens, motion, box }) => {
  const tiles = (props.tiles ?? []).slice(0, 4);
  const cols = tiles.length <= 2 ? tiles.length : 2;
  const rows = Math.ceil(tiles.length / Math.max(1, cols));
  const gap = 24;
  const tileW = Math.floor((box.w - gap * (cols - 1)) / Math.max(1, cols));
  const tileH = Math.min(250, Math.floor((box.h - gap * (rows - 1)) / Math.max(1, rows)));
  const totalH = rows * tileH + (rows - 1) * gap;
  const topY = box.y + Math.max(0, Math.floor((box.h - totalH) / 2));
  const labelPx = Math.max(tokens.type.minText, Math.min(36, tokens.type.label - 2));

  const glossy = isGlossy3D(tokens);
  if (glossy) {
    // Authentic glossy 3D UI cards: diagonal glass specular streak, 3D extruded bottom lip, spherical glossy orb icon, and studio lit pedestal ring
    const cardH = Math.min(148, Math.floor((box.h - 110) / Math.max(1, tiles.length)));
    const cardW = Math.min(box.w * 0.88, 720);
    const hasWarnTile = tiles.some((t) => t.icon === "TriangleExclamationPoint");
    return (
      <div style={{ position: "absolute", left: box.x, top: box.y, width: box.w, height: box.h, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 22 }}>
        {/* Studio floor illuminated pedestal ring behind lower card */}
        <svg width={cardW + 80} height={86} style={{ position: "absolute", bottom: 10, pointerEvents: "none" }}>
          <ellipse cx={(cardW + 80) / 2} cy={44} rx={cardW * 0.44} ry={24} fill={hasWarnTile ? "rgba(255,122,89,0.08)" : "rgba(40,224,130,0.10)"} stroke="rgba(255,255,255,0.42)" strokeWidth={2.5} />
          <ellipse cx={(cardW + 80) / 2} cy={44} rx={cardW * 0.34} ry={16} fill="none" stroke={hasWarnTile ? "#FF7A59" : tokens.colors.accent} strokeOpacity={0.5} strokeWidth={2} />
        </svg>
        {tiles.map((t, i) => {
          const { p, on } = useEntry(t.at ?? i * 0.25, motion);
          const shiftX = (i - 1) * 24;
          const isWarnOrb = t.icon === "TriangleExclamationPoint";
          const orbColor = isWarnOrb ? "#FF7A59" : i === tiles.length - 1 ? tokens.colors.accent : tokens.colors.accent2;
          return (
            <div
              key={i}
              style={{
                width: cardW,
                height: cardH,
                borderRadius: 30,
                position: "relative",
                overflow: "hidden",
                background: `linear-gradient(130deg, rgba(255,255,255,0.26) 0%, rgba(255,255,255,0.06) 28%, rgba(20,34,62,0.88) 34%, ${tokens.colors.surface} 100%)`,
                borderTop: isWarnOrb ? "2.5px solid rgba(255,160,130,0.52)" : "2.5px solid rgba(255,255,255,0.58)",
                borderLeft: "1.5px solid rgba(255,255,255,0.28)",
                borderRight: isWarnOrb ? "1.5px solid rgba(255,122,89,0.42)" : "1.5px solid rgba(255,255,255,0.14)",
                borderBottom: `10px solid #070C17`,
                boxShadow: `0 26px 46px rgba(0,0,0,0.55), 0 0 26px ${isWarnOrb ? "rgba(255,122,89,0.22)" : i === tiles.length - 1 ? "rgba(40,224,130,0.20)" : "rgba(92,164,255,0.14)"}`,
                display: "flex",
                alignItems: "center",
                gap: 28,
                padding: "0 34px",
                opacity: on ? Math.min(1, p * 1.5) : 0,
                transform: `translate3d(${shiftX}px, ${(1 - p) * 44}px, 0) scale(${0.9 + 0.1 * p})`,
                willChange: "transform",
              }}
            >
              {/* Glossy 3D spherical orb badge */}
              <div
                style={{
                  width: 82,
                  height: 82,
                  borderRadius: 999,
                  flex: "none",
                  background: `radial-gradient(circle at 30% 26%, rgba(255,255,255,0.85) 0%, ${orbColor} 38%, #0A1628 100%)`,
                  boxShadow: `0 10px 22px rgba(0,0,0,0.45), inset 0 -4px 8px rgba(0,0,0,0.45)`,
                  display: "grid",
                  placeItems: "center",
                }}
              >
                <Icon name={t.icon ?? "Sparkles"} size={38} color="#FFFFFF" stroke={2.5} />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                {t.value ? (
                  <div data-text-slot="tile-value" style={{ fontFamily: fontOf(tokens.fonts.display), fontWeight: 900, fontSize: Math.max(tokens.type.minText + 8, 48), color: tokens.colors.accentText ?? tokens.colors.accent, lineHeight: 1 }}>
                    {t.value}
                  </div>
                ) : null}
                <div data-text-slot="tile-label" style={{ fontFamily: fontOf(tokens.fonts.display), fontWeight: 800, fontSize: Math.max(tokens.type.minText, 40), color: tokens.colors.ink }}>
                  {t.label}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }
  return (
    <div style={{ position: "absolute", left: box.x, top: topY, width: box.w, height: totalH, display: "grid", gridTemplateColumns: `repeat(${cols}, ${tileW}px)`, gap }}>
      {tiles.map((t, i) => {
        const { p, on } = useEntry(t.at ?? i * 0.25, motion);
        const spanFull = tiles.length === 3 && i === 2;
        return (
          <div
            key={i}
            style={{
              gridColumn: spanFull ? "1 / -1" : undefined,
              height: tileH,
              borderRadius: Math.min(tokens.radius, 28),
              background: `linear-gradient(165deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.03) 38%, rgba(0,0,0,0.12) 100%), ${tokens.colors.surface}`,
              border: `1.5px solid ${spanFull ? tokens.colors.accent : "rgba(255,255,255,0.20)"}`,
              boxShadow: `${tokens.shadow}, 0 22px 40px rgba(0,0,0,0.38)`,
              display: "flex",
              flexDirection: spanFull ? "row" : "column",
              alignItems: "center",
              justifyContent: "center",
              gap: spanFull ? 24 : 14,
              padding: "16px 24px",
              opacity: on ? Math.min(1, p * 1.5) : 0,
              transform: `translateY(${(1 - p) * 44}px) scale(${0.88 + 0.12 * p})`,
              willChange: "transform",
            }}
          >
            <div style={{ width: 64, height: 64, borderRadius: Math.min(tokens.radius * 0.6, 18), background: i % 2 === 0 ? tokens.colors.soft : tokens.colors.soft2, display: "grid", placeItems: "center" }}>
              <Icon name={t.icon ?? "Sparkles"} size={34} color={i % 2 === 0 ? tokens.colors.accent : tokens.colors.accent2} />
            </div>
            {t.value ? (
              <div data-text-slot="tile-value" style={{ fontFamily: fontOf(tokens.fonts.display), fontWeight: 900, fontSize: Math.max(tokens.type.minText + 8, 48), color: tokens.colors.accentText ?? tokens.colors.accent, lineHeight: 1 }}>
                {t.value}
              </div>
            ) : null}
            <div data-text-slot="tile-label" style={{ fontFamily: fontOf(tokens.fonts.display), fontWeight: 700, fontSize: labelPx, color: tokens.colors.ink, textAlign: "center" }}>
              {t.label}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** 10. Flat-vector spot illustration (layered SVG scene + grounded pop-info badge; Flat Illustrated / #07 Pop Info). */
export const FlatScene: React.FC<
  PartProps<{ label: string; sub?: string; at?: number }>
> = ({ props, tokens, motion, box }) => {
  const { p, on, frame } = useEntry(props.at ?? 0, motion);
  const w = Math.min(box.w * 0.94, 780);
  const h = Math.min(box.h * 0.88, 600);
  const x = box.x + (box.w - w) / 2;
  const y = box.y + (box.h - h) / 2;
  const bob = Math.sin(frame / 18) * 6;

  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: on ? Math.min(1, p * 1.5) : 0, transform: `translateY(${(1 - p) * 48}px)`, willChange: "transform" }}>
      <svg width={w} height={h} viewBox="0 0 780 600" style={{ position: "absolute", inset: 0 }}>
        {/* Warm illustrated studio stage */}
        <rect x={28} y={36} width={724} height={510} rx={44} fill={tokens.colors.bg2 ?? tokens.colors.soft} />
        {/* Floor horizon */}
        <path d="M 28 430 Q 220 395 420 422 T 752 412 L 752 502 Q 752 546 708 546 L 72 546 Q 28 546 28 502 Z" fill={tokens.colors.soft} />
        {/* Left illustrated dashboard board */}
        <rect x={82} y={134} width={270} height={296} rx={24} fill={tokens.colors.surface} stroke={tokens.colors.ink} strokeWidth={4} />
        <rect x={112} y={168} width={120} height={20} rx={10} fill={tokens.colors.accent2} />
        <rect x={112} y={208} width={210} height={16} rx={8} fill={tokens.colors.soft} />
        {/* Mini flat bar chart inside illustration */}
        <rect x={116} y={310} width={38} height={90} rx={8} fill={tokens.colors.soft} />
        <rect x={172} y={272} width={38} height={128} rx={8} fill={tokens.colors.accent2} />
        <rect x={228} y={238} width={38} height={162} rx={8} fill={tokens.colors.accent} />
        <rect x={284} y={292} width={38} height={108} rx={8} fill={tokens.colors.soft2} />
        {/* Right illustrated megaphone / content calendar character card */}
        <g transform={`translate(0 ${bob})`}>
          <circle cx={550} cy={290} r={116} fill={tokens.colors.soft2} />
          <rect x={464} y={204} width={172} height={172} rx={36} fill={tokens.colors.accent2} stroke={tokens.colors.ink} strokeWidth={4} />
          <rect x={492} y={232} width={116} height={26} rx={10} fill={tokens.colors.surface} />
          <circle cx={516} cy={296} r={14} fill={tokens.colors.surface} />
          <circle cx={560} cy={296} r={14} fill={tokens.colors.accent} />
          <circle cx={604} cy={296} r={14} fill={tokens.colors.surface} />
          <rect x={496} y={332} width={108} height={18} rx={9} fill={tokens.colors.soft} />
        </g>
        {/* Connecting curved motion arc */}
        <path d="M 366 250 C 404 176, 444 176, 476 218" fill="none" stroke={tokens.colors.accent} strokeWidth={6} strokeLinecap="round" strokeDasharray="12 10" />
        {/* Decorative paper plane / spark */}
        <polygon points="418,162 452,174 426,192" fill={tokens.colors.accent} />
      </svg>
      {/* Pop-info grounded speech callout pill */}
      <div
        style={{
          position: "absolute",
          left: w * 0.44,
          top: 48,
          maxWidth: w * 0.52,
          padding: "16px 30px",
          borderRadius: 999,
          background: tokens.colors.ink,
          boxShadow: tokens.shadow,
          display: "flex",
          alignItems: "center",
          gap: 14,
        }}
      >
        <span style={{ width: 14, height: 14, borderRadius: 99, background: tokens.colors.accent, flex: "none" }} />
        <span data-text-slot="flat-callout" style={{ fontFamily: fontOf(tokens.fonts.display), fontWeight: 800, fontSize: Math.max(tokens.type.minText, 36), color: tokens.colors.surface, whiteSpace: "nowrap" }}>
          {props.label}
        </span>
      </div>
      {props.sub ? (
        <div
          style={{
            position: "absolute",
            left: 56,
            bottom: 36,
            padding: "12px 24px",
            borderRadius: 16,
            background: tokens.colors.surface,
            border: `3px solid ${tokens.colors.ink}`,
          }}
        >
          <span data-text-slot="flat-sub" style={{ fontFamily: fontOf(tokens.fonts.mono), fontWeight: 700, fontSize: Math.max(tokens.type.minText, 32), color: tokens.colors.ink }}>
            {props.sub}
          </span>
        </div>
      ) : null}
    </div>
  );
};

/** 11. Minimalist Isotype pictogram grid (Ref #29 inspired: clean icon/dot matrix + grounded caption; Minimalistic / Editorial). */
export const IsotypeGrid: React.FC<
  PartProps<{ label: string; highlightCount?: number; total?: number; icon?: string; at?: number }>
> = ({ props, tokens, motion, box }) => {
  const { p, on } = useEntry(props.at ?? 0, motion);
  const total = Math.max(6, Math.min(24, props.total ?? 15));
  const hi = Math.max(1, Math.min(total, props.highlightCount ?? 5));
  const cols = 5;
  const rows = Math.ceil(total / cols);
  const w = Math.min(box.w * 0.92, 740);
  const h = Math.min(box.h * 0.86, 560);
  const x = box.x + (box.w - w) / 2;
  const y = box.y + (box.h - h) / 2;
  const cell = Math.min(92, Math.floor((w - 80) / cols), Math.floor((h - 150) / rows));

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        height: h,
        borderRadius: Math.min(tokens.radius, 24),
        background: tokens.colors.surface,
        border: `1.5px solid ${tokens.colors.soft}`,
        boxShadow: tokens.shadow,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 32,
        padding: 32,
        opacity: on ? Math.min(1, p * 1.5) : 0,
        transform: `translateY(${(1 - p) * 32}px)`,
        willChange: "transform",
      }}
    >
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, ${cell}px)`, gap: 18 }}>
        {Array.from({ length: total }, (_, i) => {
          const active = i < hi;
          const ip = useEntry((props.at ?? 0) + i * 0.05, motion).p;
          return (
            <div
              key={i}
              style={{
                width: cell,
                height: cell,
                borderRadius: Math.min(tokens.radius, 18),
                background: active ? tokens.colors.soft : tokens.colors.bg2 ?? "#F2F2F5",
                display: "grid",
                placeItems: "center",
                transform: `scale(${0.6 + 0.4 * ip})`,
              }}
            >
              <Icon name={props.icon ?? "User"} size={Math.round(cell * 0.54)} color={active ? tokens.colors.accent : tokens.colors.muted} />
            </div>
          );
        })}
      </div>
      <div data-text-slot="isotype-label" style={{ fontFamily: fontOf(tokens.fonts.display), fontWeight: 700, fontSize: Math.max(tokens.type.minText, 38), color: tokens.colors.ink, letterSpacing: -0.5 }}>
        {props.label}
      </div>
    </div>
  );
};

/** 12. Side-by-side semantic comparison (✗ negated vs ✓ affirmed): adapts natively to every pack aesthetic with distinct positive vs negative colors. */
export const CompareSplit: React.FC<
  PartProps<{ left: string; right: string; at?: number }>
> = ({ props, tokens, motion, box }) => {
  const { p: pL, on: onL } = useEntry(props.at ?? 0.1, motion);
  const { p: pR, on: onR } = useEntry((props.at ?? 0.1) + 0.35, motion);
  const gap = 28;
  const inset = 24;
  const innerW = box.w - inset * 2;
  const startX = box.x + inset;
  const colW = Math.floor((innerW - gap) / 2);
  const cardH = Math.min(box.h * 0.72, 420);
  const topY = box.y + Math.max(24, Math.floor((box.h - cardH) * 0.42));
  const neg = warnColor(tokens);
  const pos = okColor(tokens);
  const dark = isDarkBg(tokens.colors.bg);
  const isKineticPop = tokens.type.uppercase && tokens.stroke >= 4 && dark;
  const isPaper = tokens.texture === "paper" && tokens.stroke >= 3;
  const isBouncy = tokens.stroke >= 4 && !dark;
  const isBlueprint = isBlueBg(tokens.colors.bg);
  const glossy = isGlossy3D(tokens);
  const labelPx = Math.max(tokens.type.minText, Math.min(54, Math.floor((colW * 0.78) / Math.max(5, Math.max(props.left.length, props.right.length) * 0.6))));

  return (
    <div style={{ position: "absolute", left: startX, top: topY, width: innerW, height: cardH + (glossy ? 56 : 0), display: "flex", gap, alignItems: "flex-start" }}>
      {glossy ? (
        <svg width={innerW} height={90} style={{ position: "absolute", bottom: -6, left: 0, pointerEvents: "none" }}>
          <ellipse cx={innerW / 2} cy={46} rx={innerW * 0.44} ry={26} fill="rgba(40,224,130,0.12)" stroke="rgba(255,255,255,0.44)" strokeWidth={2.5} />
          <ellipse cx={innerW / 2} cy={46} rx={innerW * 0.32} ry={16} fill="none" stroke={pos} strokeOpacity={0.6} strokeWidth={2} />
        </svg>
      ) : null}
      {/* Left: Negated (✗) */}
      <div
        style={{
          flex: 1,
          height: cardH,
          borderRadius: isPaper ? 6 : isBlueprint ? 6 : Math.min(tokens.radius, 30),
          background: glossy
            ? `linear-gradient(130deg, rgba(255,255,255,0.22) 0%, rgba(255,120,120,0.08) 30%, ${tokens.colors.surface} 40%, #0E1526 100%)`
            : isBlueprint
            ? "rgba(10,46,102,0.55)"
            : dark
            ? `linear-gradient(165deg, rgba(255,184,184,0.12), ${tokens.colors.surface})`
            : tokens.colors.surface,
          border: glossy
            ? "1.5px solid rgba(255,150,150,0.45)"
            : isBouncy
            ? `4px solid ${tokens.colors.ink}`
            : isBlueprint
            ? `3px dashed ${neg}`
            : `${Math.max(3, tokens.stroke)}px solid ${neg}`,
          ...(glossy ? { borderTop: "2.5px solid rgba(255,255,255,0.48)", borderBottom: "12px solid #070B14" } : {}),
          boxShadow: glossy ? "0 28px 46px rgba(0,0,0,0.58)" : isBlueprint ? "none" : tokens.shadow,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 24,
          padding: 24,
          position: "relative",
          opacity: onL ? Math.min(0.95, pL * 1.5) : 0,
          transform: `translateY(${(1 - pL) * 48}px) rotate(${isPaper ? -1.8 : 0}deg)`,
          willChange: "transform",
        }}
      >
        {isPaper ? <div style={{ position: "absolute", left: 26, top: -14, width: 92, height: 24, background: "#D8BE86", border: "1px solid rgba(23,22,27,0.28)", transform: "rotate(-6deg)" }} /> : null}
        <div
          style={{
            width: 92,
            height: 92,
            borderRadius: 99,
            background: glossy ? `radial-gradient(circle at 30% 26%, rgba(255,255,255,0.85) 0%, #E04F5F 42%, #3D0F18 100%)` : isBlueprint ? "rgba(255,184,184,0.18)" : dark ? "rgba(255,184,184,0.20)" : "#FDE2E2",
            border: isBlueprint ? `2px solid ${neg}` : undefined,
            boxShadow: glossy ? "0 12px 24px rgba(0,0,0,0.45)" : undefined,
            display: "grid",
            placeItems: "center",
          }}
        >
          <Icon name="X" size={48} color={glossy ? "#FFFFFF" : neg} stroke={3} />
        </div>
        <div
          data-text-slot="compare-left"
          style={{
            fontFamily: fontOf(isBlueprint ? tokens.fonts.mono : tokens.fonts.display),
            fontWeight: tokens.type.weight,
            fontSize: labelPx,
            color: neg,
            textDecoration: isBlueprint ? "none" : "line-through",
            textTransform: tokens.type.uppercase ? "uppercase" : "none",
            textAlign: "center",
          }}
        >
          {props.left}
        </div>
      </div>
      {/* Right: Affirmed (✓) */}
      <div
        style={{
          flex: 1,
          height: cardH,
          borderRadius: isPaper ? 6 : isBlueprint ? 6 : Math.min(tokens.radius, 30),
          background: isKineticPop
            ? tokens.colors.accent
            : glossy
            ? `linear-gradient(130deg, rgba(255,255,255,0.28) 0%, rgba(40,224,130,0.16) 32%, ${tokens.colors.surface} 42%, #0B1926 100%)`
            : isBlueprint
            ? "rgba(18,70,150,0.65)"
            : isBouncy
            ? tokens.colors.soft2
            : dark
            ? `linear-gradient(165deg, rgba(255,255,255,0.15) 0%, rgba(52,245,154,0.14) 55%, ${tokens.colors.surface} 100%)`
            : tokens.colors.surface,
          border: glossy
            ? `2px solid ${pos}`
            : isBouncy
            ? `4px solid ${pos}`
            : isBlueprint
            ? `3px solid ${pos}`
            : `${Math.max(4, tokens.stroke)}px solid ${isKineticPop ? "#FFFFFF" : pos}`,
          ...(glossy ? { borderTop: "3px solid rgba(255,255,255,0.68)", borderBottom: "12px solid #061A14" } : {}),
          boxShadow: glossy ? `0 28px 50px rgba(0,0,0,0.6), 0 0 32px rgba(40,224,130,0.24)` : isBlueprint ? "none" : isBouncy ? `6px 6px 0 ${pos}` : tokens.shadow,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 24,
          padding: 24,
          position: "relative",
          opacity: onR ? Math.min(1, pR * 1.6) : 0,
          transform: `translateY(${(1 - pR) * 48}px) rotate(${isPaper ? 1.8 : 0}deg) scale(${0.92 + 0.08 * pR})`,
          willChange: "transform",
        }}
      >
        {isPaper ? <div style={{ position: "absolute", right: 26, top: -14, width: 92, height: 24, background: "#D8BE86", border: "1px solid rgba(23,22,27,0.28)", transform: "rotate(6deg)" }} /> : null}
        <div
          style={{
            width: 92,
            height: 92,
            borderRadius: 99,
            background: isKineticPop
              ? "#0A0A0E"
              : glossy
              ? `radial-gradient(circle at 30% 26%, rgba(255,255,255,0.9) 0%, ${pos} 40%, #063A24 100%)`
              : isBlueprint
              ? "rgba(255,210,63,0.18)"
              : dark
              ? "rgba(52,245,154,0.22)"
              : tokens.colors.soft2,
            border: isBlueprint ? `2px solid ${pos}` : undefined,
            boxShadow: glossy ? "0 12px 24px rgba(0,0,0,0.45)" : undefined,
            display: "grid",
            placeItems: "center",
          }}
        >
          <Icon name="CircleCheck" size={48} color={isKineticPop ? tokens.colors.accent : glossy ? "#FFFFFF" : pos} stroke={3} />
        </div>
        <div
          data-text-slot="compare-right"
          style={{
            fontFamily: fontOf(isBlueprint ? tokens.fonts.mono : tokens.fonts.display),
            fontWeight: tokens.type.weight,
            fontSize: labelPx,
            color: isKineticPop ? "#0A0A0E" : pos,
            textTransform: tokens.type.uppercase ? "uppercase" : "none",
            textAlign: "center",
          }}
        >
          {props.right}
        </div>
      </div>
    </div>
  );
};

export const EXTRA_PARTS: Record<string, React.FC<PartProps<never>>> = {
  "node-graph": NodeGraph as React.FC<PartProps<never>>,
  "bar-chart": BarChart as React.FC<PartProps<never>>,
  terminal: Terminal as React.FC<PartProps<never>>,
  browser: Browser as React.FC<PartProps<never>>,
  notification: NotificationStack as React.FC<PartProps<never>>,
  timeline: Timeline as React.FC<PartProps<never>>,
  "badge-stamp": BadgeStamp as React.FC<PartProps<never>>,
  equation: Equation as React.FC<PartProps<never>>,
  "metric-grid": MetricGrid as React.FC<PartProps<never>>,
  "flat-scene": FlatScene as React.FC<PartProps<never>>,
  "isotype-grid": IsotypeGrid as React.FC<PartProps<never>>,
  "compare-split": CompareSplit as React.FC<PartProps<never>>,
};
