// One beat = one React component (doc 29 s5 step 5). Self-contained so beats render and cache as independent chunks:
// the transition is an entry of this beat's own content over its own background (never a crossfade with the previous beat).
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { Circle } from "@remotion/shapes";
import type { Beat, WordTime } from "../../../contracts/engine_v1/schema";
import type { Pack } from "../../packs/types";
import type { Box } from "../../plan/zones";
import { KineticHeadline } from "../parts/KineticHeadline";
import { regions } from "./layout";
import { PART_REGISTRY } from "./registry";
import { QaProbe } from "./QaProbe";

const transitionStyle = (kind: string, p: number): React.CSSProperties => {
  const q = 1 - p;
  switch (kind) {
    case "slide-up":
      return { transform: `translate3d(0, ${q * 220}px, 0)`, opacity: Math.min(1, p * 2) };
    case "push-left":
      return { transform: `translate3d(${q * 1080}px, 0, 0)` };
    case "wipe-up":
      return { clipPath: `inset(${q * 100}% 0 0 0)` };
    case "zoom-in":
      return { transform: `scale(${0.86 + 0.14 * p})`, opacity: Math.min(1, p * 2) };
    default:
      return {};
  }
};

export const BeatView: React.FC<{ beat: Beat; words: WordTime[]; pack: Pack; area: Box; qa?: boolean }> = ({ beat, words, pack, area, qa = false }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = pack.tokens;
  const rel = words
    .filter((w) => w.s >= beat.from - 1e-6 && w.s < beat.to - 1e-6)
    .map((w) => ({ w: w.w, s: +(w.s - beat.from).toFixed(3), e: +(w.e - beat.from).toFixed(3) }));
  const text = beat.headline?.text ?? rel.map((w) => w.w).join(" ");
  const R = regions(beat.layout, area, text, t);
  const tf = Math.max(1, pack.motion.transitionFrames);
  const tp = beat.transition_in === "cut" ? 1 : interpolate(frame, [0, tf], [0, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const push = beat.camera?.move === "push-in" ? interpolate(frame, [0, durationInFrames], [1, 1 + pack.motion.cameraPush]) : 1;
  const drift = interpolate(frame, [0, durationInFrames], [0, 24]);
  return (
    <AbsoluteFill data-beat-root style={{ background: t.colors.bg }}>
      {/* decorative background shapes: static raster, moved by transform only */}
      <div style={{ position: "absolute", left: area.x - 120, top: R.visual.y - 40, transform: `translateX(${drift}px)`, willChange: "transform" }}>
        <Circle radius={Math.min(260, area.w * 0.3)} fill={t.colors.soft} />
      </div>
      <div style={{ position: "absolute", left: area.x + area.w - 160, top: R.visual.y + R.visual.h * 0.55, transform: `translateX(${-drift}px)`, willChange: "transform" }}>
        <Circle radius={Math.min(130, area.w * 0.15)} fill={t.colors.soft2} />
      </div>
      <AbsoluteFill style={transitionStyle(beat.transition_in, tp)}>
        <div style={{ position: "absolute", left: R.headline.x, top: R.headline.y, width: R.headline.w }}>
          <KineticHeadline
            words={rel}
            emphasis={beat.headline?.highlight}
            maxWidth={R.headline.w}
            align={R.align}
            style={{
              font: t.fonts.display,
              size: R.headlineSize,
              weight: t.type.weight,
              color: t.colors.ink,
              letterSpacing: t.type.letterSpacing,
              uppercase: t.type.uppercase,
              entry: pack.motion.entry,
              emphasis: {
                font: t.emphasis.useEmphasisFont ? t.fonts.emphasis : undefined,
                italic: t.emphasis.italic,
                weight: t.emphasis.useEmphasisFont ? 400 : undefined,
                color: t.colors.accentText ?? t.colors.accent,
                underline: t.emphasis.underline ? t.colors.accent : undefined,
              },
            }}
          />
        </div>
        {/* only the visual layer gets the camera push; text is never scaled */}
        <AbsoluteFill style={{ transform: `scale(${push})`, transformOrigin: `${R.visual.x + R.visual.w / 2}px ${R.visual.y + R.visual.h / 2}px`, willChange: "transform" }}>
          {beat.parts.map((p, i) => {
            const C = PART_REGISTRY[p.part];
            if (!C) return null;
            return <C key={i} props={p.props as never} tokens={t} motion={pack.motion} box={R.visual} />;
          })}
        </AbsoluteFill>
      </AbsoluteFill>
      <span data-beat={beat.id} data-fps={fps} style={{ display: "none" }} />
      <QaProbe beat={beat.id} enabled={qa} />
    </AbsoluteFill>
  );
};
