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

const textureStyle = (kind: Pack["tokens"]["texture"]): React.CSSProperties | null => {
  switch (kind) {
    case "grid":
      return { backgroundImage: "linear-gradient(rgba(128,128,128,0.09) 1px, transparent 1px), linear-gradient(90deg, rgba(128,128,128,0.09) 1px, transparent 1px)", backgroundSize: "48px 48px" };
    case "dots":
      return { backgroundImage: "radial-gradient(rgba(128,128,128,0.16) 1.5px, transparent 1.5px)", backgroundSize: "28px 28px" };
    case "paper":
      return { backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.018) 0 2px, transparent 2px 6px), repeating-linear-gradient(90deg, rgba(0,0,0,0.012) 0 1px, transparent 1px 5px)" };
    case "grain":
      return { backgroundImage: "radial-gradient(rgba(0,0,0,0.05) 1px, transparent 0), radial-gradient(rgba(255,255,255,0.05) 1px, transparent 0)", backgroundSize: "14px 14px", backgroundPosition: "0 0, 7px 7px" };
    default:
      return null;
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
  const scale = beat.style?.headlineScale ?? 1;
  const headlineSize = scale === 1 ? R.headlineSize : Math.max(t.type.minText, Math.min(Math.round(R.headlineSize * scale), Math.floor(R.headline.h / 1.12)));
  const visualBox = beat.style?.offsetY ? { ...R.visual, y: R.visual.y + beat.style.offsetY } : R.visual;
  const tex = textureStyle(t.texture);
  const tf = Math.max(1, pack.motion.transitionFrames);
  const tp = beat.transition_in === "cut" ? 1 : interpolate(frame, [0, tf], [0, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const push = beat.camera?.move === "push-in" ? interpolate(frame, [0, durationInFrames], [1, 1 + pack.motion.cameraPush]) : 1;
  const drift = interpolate(frame, [0, durationInFrames], [0, 24]);
  return (
    <AbsoluteFill data-beat-root style={{ background: t.colors.bg }}>
      {tex ? <AbsoluteFill style={{ ...tex, pointerEvents: "none" }} /> : null}
      {/* decorative background shapes: static raster, moved by transform only */}
      {t.decor !== false ? (
        <>
          <div style={{ position: "absolute", left: area.x - 120, top: visualBox.y - 40, transform: `translateX(${drift}px)`, willChange: "transform" }}>
            <Circle radius={Math.min(260, area.w * 0.3)} fill={t.colors.soft} />
          </div>
          <div style={{ position: "absolute", left: area.x + area.w - 160, top: visualBox.y + visualBox.h * 0.55, transform: `translateX(${-drift}px)`, willChange: "transform" }}>
            <Circle radius={Math.min(130, area.w * 0.15)} fill={t.colors.soft2} />
          </div>
        </>
      ) : null}
      <AbsoluteFill style={transitionStyle(beat.transition_in, tp)}>
        <div style={{ position: "absolute", left: R.headline.x, top: R.headline.y, width: R.headline.w }}>
          <KineticHeadline
            words={rel}
            emphasis={beat.headline?.highlight}
            maxWidth={R.headline.w}
            align={R.align}
            style={{
              font: t.fonts.display,
              size: headlineSize,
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
        <AbsoluteFill style={{ transform: `scale(${push})`, transformOrigin: `${visualBox.x + visualBox.w / 2}px ${visualBox.y + visualBox.h / 2}px`, willChange: "transform" }}>
          {beat.parts.map((p, i) => {
            const C = PART_REGISTRY[p.part];
            if (!C) return null;
            return <C key={i} props={p.props as never} tokens={t} motion={pack.motion} box={visualBox} />;
          })}
        </AbsoluteFill>
      </AbsoluteFill>
      <span data-beat={beat.id} data-fps={fps} style={{ display: "none" }} />
      <QaProbe beat={beat.id} enabled={qa} />
    </AbsoluteFill>
  );
};
