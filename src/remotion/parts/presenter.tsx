// B5 (S8) Animated Layered Presenter Part (RF-F028 stock human, RF-F029 consistent mascot, RF-F030 stylized own-photo).
// Driven by deterministic word_times -> 9-shape Rhubarb mouth visemes (zero installs required; upgrades cleanly if Rhubarb is installed).
import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { STOCK_PRESENTERS, type PresenterSpec } from "../../presenters/catalog";
import { visemeAtFrame, visemesFromWords } from "../../presenters/visemes";
import type { WordTime } from "../../../contracts/engine_v1/schema";
import { MouthSvg } from "./characters";
import type { PartProps } from "./core";

const fontOf = (f: string) => `${f}, "Noto Sans Devanagari", "Noto Sans", sans-serif`;

export type PresenterStageProps = {
  presenterId?: string;
  label?: string;
  line: string;
  wordTimes?: WordTime[];
  at?: number;
};

export const PresenterStage: React.FC<PartProps<PresenterStageProps>> = ({ props, tokens, motion, box }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const start = Math.round((props.at ?? 0.1) * fps);
  const p = spring({ frame: frame - start, fps, config: motion.spring });
  const on = frame >= start;
  const minText = Math.max(32, tokens.type.minText);
  const spec: PresenterSpec =
    STOCK_PRESENTERS.find((s) => s.id === props.presenterId) ?? STOCK_PRESENTERS[0];
  const cues = props.wordTimes?.length
    ? visemesFromWords(props.wordTimes)
    : visemesFromWords(props.line.split(/\s+/).map((w, i) => ({ w, s: 0.2 + i * 0.26, e: 0.2 + (i + 0.85) * 0.26 })));
  const mouth = visemeAtFrame(cues, frame, fps);
  const isTalking = mouth !== "X";
  const nod = Math.sin(frame / 14) * (isTalking ? 4 : 1.5);
  const blink = frame % 88 >= 83 && frame % 88 <= 86;
  const isMascot = spec.kind === "mascot";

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
        background: spec.palette.bg,
        border: `3px solid ${spec.palette.outfit}`,
        boxShadow: "0 20px 44px rgba(15,23,42,0.22)",
        opacity: on ? Math.min(1, p * 1.5) : 0,
      }}
    >
      <svg width="100%" height="100%" viewBox="0 0 800 840" preserveAspectRatio="xMidYMid slice">
        {/* Studio ring glow behind presenter */}
        <circle cx={400} cy={360} r={245} fill={spec.palette.accent} opacity={0.18} />
        <circle cx={400} cy={360} r={195} fill="none" stroke={spec.palette.accent} strokeWidth={5} opacity={isTalking ? 0.65 : 0.28} />

        {isMascot ? (
          /* Consistent Mascot Presenter (RF-F029: seeded geometric robot/owl/spark with live mouth screen) */
          <g transform={`translate(400, ${410 + nod})`}>
            <line x1={0} y1={-205} x2={0} y2={-155} stroke={spec.palette.outfit} strokeWidth={12} strokeLinecap="round" />
            <circle cx={0} cy={-215} r={18} fill={spec.palette.accent} />
            {/* Body */}
            <rect x={-120} y={40} width={240} height={190} rx={52} fill={spec.palette.outfit} />
            <rect x={-64} y={90} width={128} height={64} rx={18} fill={spec.palette.hair} />
            {/* Head */}
            <rect x={-145} y={-165} width={290} height={210} rx={54} fill={spec.palette.skin} stroke={spec.palette.outfit} strokeWidth={10} />
            {/* Visor face screen */}
            <rect x={-115} y={-130} width={230} height={140} rx={34} fill={spec.palette.hair} />
            {/* Glowing LED Eyes */}
            {blink ? (
              <>
                <line x1={-66} y1={-75} x2={-26} y2={-75} stroke={spec.palette.accent} strokeWidth={8} strokeLinecap="round" />
                <line x1={26} y1={-75} x2={66} y2={-75} stroke={spec.palette.accent} strokeWidth={8} strokeLinecap="round" />
              </>
            ) : (
              <>
                <circle cx={-46} cy={-75} r={18} fill={spec.palette.accent} />
                <circle cx={46} cy={-75} r={18} fill={spec.palette.accent} />
              </>
            )}
            {/* Live Lip-Sync LED Mouth */}
            <MouthSvg shape={mouth} cx={0} cy={-24} scale={1.3} color={spec.palette.accent} />
          </g>
        ) : (
          /* Illustrated Human Host Presenter (RF-F028) */
          <g transform={`translate(400, ${430 + nod})`}>
            {/* Shoulders / Jacket */}
            <path d="M -200 260 Q -180 95 -80 80 L 80 80 Q 180 95 200 260 Z" fill={spec.palette.outfit} />
            <polygon points="-46,80 0,152 46,80" fill="#FFFFFF" />
            {/* Neck */}
            <rect x={-30} y={32} width={60} height={66} rx={20} fill={spec.palette.skin} />
            {/* Hair back */}
            <ellipse cx={0} cy={-105} rx={124} ry={136} fill={spec.palette.hair} />
            {/* Face */}
            <ellipse cx={0} cy={-85} rx={102} ry={122} fill={spec.palette.skin} />
            {/* Hair front sweep */}
            <path d="M -104 -112 Q -40 -212 104 -128 Q 92 -218 0 -220 Q -105 -216 -104 -112 Z" fill={spec.palette.hair} />
            {/* Eyes */}
            {blink ? (
              <>
                <line x1={-54} y1={-96} x2={-22} y2={-96} stroke="#1F2937" strokeWidth={6} strokeLinecap="round" />
                <line x1={22} y1={-96} x2={54} y2={-96} stroke="#1F2937" strokeWidth={6} strokeLinecap="round" />
              </>
            ) : (
              <>
                <circle cx={-38} cy={-96} r={11} fill="#1F2937" />
                <circle cx={-34} cy={-100} r={3.5} fill="#FFFFFF" />
                <circle cx={38} cy={-96} r={11} fill="#1F2937" />
                <circle cx={42} cy={-100} r={3.5} fill="#FFFFFF" />
              </>
            )}
            {/* Eyebrows */}
            <path d="M -56 -122 Q -38 -130 -20 -122" fill="none" stroke={spec.palette.hair} strokeWidth={6} strokeLinecap="round" />
            <path d="M 20 -122 Q 38 -130 56 -122" fill="none" stroke={spec.palette.hair} strokeWidth={6} strokeLinecap="round" />
            {/* Live Lip-Sync Mouth */}
            <MouthSvg shape={mouth} cx={0} cy={-34} scale={1.3} color="#7F1D1D" />
          </g>
        )}
      </svg>

      {/* Presenter Name Tag + Grounded Spoken Line */}
      <div
        style={{
          position: "absolute",
          left: 24,
          right: 24,
          bottom: 24,
          background: "#0F172A",
          border: `2px solid ${spec.palette.accent}`,
          borderRadius: 20,
          padding: "18px 24px",
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        {props.label ? (
          <span data-text-slot="presenter-name" style={{ fontFamily: fontOf(tokens.fonts.mono), fontWeight: 800, fontSize: minText, color: spec.palette.accent }}>
            {props.label}
          </span>
        ) : null}
        <span data-text-slot="presenter-line" style={{ fontFamily: fontOf(tokens.fonts.body), fontWeight: 600, fontSize: Math.max(minText + 2, 34), color: "#F8FAFC", lineHeight: 1.25 }}>
          {props.line}
        </span>
      </div>
    </div>
  );
};

export const PRESENTER_PARTS: Record<string, React.FC<PartProps<never>>> = {
  "presenter-stage": PresenterStage as React.FC<PartProps<never>>,
};
