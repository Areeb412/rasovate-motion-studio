// B1 spike beat 2: blueprint (technical drawing). Reuse: @remotion/paths evolvePath (stroke draw-on), @remotion/shapes makeRect, remotion interpolate.
// Cost notes: the grid is one static layer rasterised once and moved by a compositor transform (no per-frame repaint);
// labels are SVG <text> (no foreignObject).
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { evolvePath } from "@remotion/paths";
import { makeRect } from "@remotion/shapes";
import { KineticHeadline } from "../parts/KineticHeadline";
import { WordTime, wordFrame, bare } from "../../plan/words";
import { SPIKE_ZONES as Z } from "./zones";

const C = { bg: "#0D3B82", line: "#D8E8FF", faint: "rgba(216,232,255,0.10)", major: "rgba(216,232,255,0.20)", yellow: "#FFD23F" };

const draw = (frame: number, start: number, len: number) =>
  interpolate(frame, [start, start + len], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });

const Stroke: React.FC<{ d: string; p: number; width?: number; opacity?: number }> = ({ d, p, width = 4, opacity = 1 }) => {
  if (p <= 0) return null;
  const ev = evolvePath(p, d);
  return <path d={d} fill="none" stroke={C.line} strokeOpacity={opacity} strokeWidth={width} strokeLinecap="round" strokeDasharray={ev.strokeDasharray} strokeDashoffset={ev.strokeDashoffset} />;
};

const Box: React.FC<{ x: number; y: number; w: number; h: number; start: number; label: string }> = ({ x, y, w, h, start, label }) => {
  const frame = useCurrentFrame();
  const { path } = makeRect({ width: w, height: h, cornerRadius: 6 });
  const hatch = `M 16 ${h - 16} L ${w - 16} ${h - 16}`;
  const labelOn = interpolate(frame, [start + 8, start + 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <g transform={`translate(${x} ${y})`}>
      <Stroke d={path} p={draw(frame, start, 16)} />
      <Stroke d={hatch} p={draw(frame, start + 10, 12)} width={2} opacity={0.35} />
      <text
        data-text-slot="label"
        x={w / 2}
        y={h / 2}
        textAnchor="middle"
        dominantBaseline="central"
        fill={C.line}
        opacity={labelOn}
        style={{ fontFamily: "JetBrains Mono", fontWeight: 600, fontSize: 44, letterSpacing: 4, textTransform: "uppercase" }}
      >
        {label}
      </text>
    </g>
  );
};

const Arrow: React.FC<{ x: number; y0: number; y1: number; start: number }> = ({ x, y0, y1, start }) => {
  const frame = useCurrentFrame();
  return (
    <g>
      <Stroke d={`M ${x} ${y0} L ${x} ${y1}`} p={draw(frame, start, 10)} />
      <Stroke d={`M ${x - 14} ${y1 - 18} L ${x} ${y1} L ${x + 14} ${y1 - 18}`} p={draw(frame, start + 8, 6)} />
    </g>
  );
};

const GRID_BG = `linear-gradient(${C.major} 2px, transparent 2px), linear-gradient(90deg, ${C.major} 2px, transparent 2px), linear-gradient(${C.faint} 1px, transparent 1px), linear-gradient(90deg, ${C.faint} 1px, transparent 1px)`;

export const BlueprintBeat: React.FC<{ words: WordTime[]; emphasis: string }> = ({ words, emphasis }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const f = (t: string, fb: number) => {
    const w = words.find((x) => bare(x.w) === t);
    return w ? wordFrame(w.s, fps) : fb;
  };
  const fR = f("research", 60), fS = f("script", 75), fE = f("edit", 90);
  const refLine = draw(frame, 4, 20);
  const dim = draw(frame, fR, Math.max(10, fE + 12 - fR));
  const pan = interpolate(frame, [0, durationInFrames], [0, -24]);
  const boxW = 520, boxH = 140, bx = 200;
  const ys = [700, 920, 1140];
  const refD = `M ${Z.content.x0} 650 L ${Z.content.x1} 650`;
  const dimD = `M 860 ${ys[0]} L 860 ${ys[2] + boxH}`;
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      {/* static grid, rasterised once; only its transform changes */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920 + 180, backgroundImage: GRID_BG, backgroundSize: "180px 180px, 180px 180px, 36px 36px, 36px 36px", transform: `translate3d(0, ${pan}px, 0)`, willChange: "transform" }} />
      <div style={{ position: "absolute", left: Z.content.x0, top: 280, width: Z.content.x1 - Z.content.x0 }}>
        <KineticHeadline
          words={words}
          emphasis={emphasis}
          maxWidth={860}
          style={{ font: "Space Grotesk", size: 70, weight: 700, color: "#FFFFFF", uppercase: true, letterSpacing: 1, lineHeight: 1.05, emphasis: { color: C.yellow } }}
        />
      </div>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <clipPath id="ref-reveal">
            <rect x={Z.content.x0} y={630} width={(Z.content.x1 - Z.content.x0) * refLine} height={40} />
          </clipPath>
        </defs>
        <path d={refD} stroke={C.yellow} strokeWidth={4} strokeDasharray="18 14" fill="none" clipPath="url(#ref-reveal)" />
        <Box x={bx} y={ys[0]} w={boxW} h={boxH} start={fR} label="research" />
        <Arrow x={bx + boxW / 2} y0={ys[0] + boxH + 12} y1={ys[1] - 12} start={fS - 6} />
        <Box x={bx} y={ys[1]} w={boxW} h={boxH} start={fS} label="script" />
        <Arrow x={bx + boxW / 2} y0={ys[1] + boxH + 12} y1={ys[2] - 12} start={fE - 6} />
        <Box x={bx} y={ys[2]} w={boxW} h={boxH} start={fE} label="edit" />
        <g opacity={0.8}>
          <Stroke d={dimD} p={dim} width={3} />
          {dim > 0 ? <path d={`M 836 ${ys[0]} L 884 ${ys[0]} M 848 ${ys[0] + 18} L 860 ${ys[0]} L 872 ${ys[0] + 18}`} stroke={C.line} strokeWidth={3} fill="none" /> : null}
          {dim > 0.98 ? <path d={`M 836 ${ys[2] + boxH} L 884 ${ys[2] + boxH}`} stroke={C.line} strokeWidth={3} fill="none" /> : null}
        </g>
      </svg>
    </AbsoluteFill>
  );
};
