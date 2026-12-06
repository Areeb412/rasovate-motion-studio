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

const textureStyle = (kind: Pack["tokens"]["texture"], family: Pack["family"]): React.CSSProperties | null => {
  switch (kind) {
    case "grid":
      return family === "blueprint"
        ? {
            backgroundImage:
              "linear-gradient(rgba(216,232,255,0.20) 2px, transparent 2px), linear-gradient(90deg, rgba(216,232,255,0.20) 2px, transparent 2px), linear-gradient(rgba(216,232,255,0.09) 1px, transparent 1px), linear-gradient(90deg, rgba(216,232,255,0.09) 1px, transparent 1px)",
            backgroundSize: "180px 180px, 180px 180px, 36px 36px, 36px 36px",
          }
        : {
            backgroundImage: "linear-gradient(rgba(128,128,128,0.11) 1px, transparent 1px), linear-gradient(90deg, rgba(128,128,128,0.11) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          };
    case "dots":
      return { backgroundImage: "radial-gradient(rgba(128,128,128,0.20) 1.5px, transparent 1.5px)", backgroundSize: "28px 28px" };
    case "paper":
      return { backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.022) 0 2px, transparent 2px 6px), repeating-linear-gradient(90deg, rgba(0,0,0,0.015) 0 1px, transparent 1px 5px)" };
    case "grain":
      return { backgroundImage: "radial-gradient(rgba(128,128,128,0.09) 1px, transparent 0), radial-gradient(rgba(255,255,255,0.05) 1px, transparent 0)", backgroundSize: "14px 14px", backgroundPosition: "0 0, 7px 7px" };
    default:
      return null;
  }
};

/** Family-native background chrome: static or transform-only layers so 2-core CPU render stays fast. */
const FamilyBackdrop: React.FC<{ pack: Pack; area: Box; visualBox: Box; headlineBox: Box; drift: number; accentOverride?: string }> = ({ pack, area, visualBox, headlineBox, drift, accentOverride }) => {
  const t = pack.tokens;
  const dividerY = visualBox.y - 18;
  if (pack.family === "blueprint") {
    return (
      <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <line x1={area.x} y1={dividerY} x2={area.x + area.w} y2={dividerY} stroke={t.colors.accent} strokeWidth={3} strokeDasharray="16 12" />
        <path d={`M ${area.x - 16} ${area.y} L ${area.x - 16} ${area.y - 16} L ${area.x} ${area.y - 16}`} fill="none" stroke={t.colors.ink} strokeOpacity={0.5} strokeWidth={2.5} />
        <path d={`M ${area.x + area.w} ${area.y - 16} L ${area.x + area.w + 16} ${area.y - 16} L ${area.x + area.w + 16} ${area.y}`} fill="none" stroke={t.colors.ink} strokeOpacity={0.5} strokeWidth={2.5} />
      </svg>
    );
  }
  if (pack.family === "glow") {
    if (pack.id === "neon-glow") {
      // Distinct synthwave horizon orb glow (magenta + warm amber + cyan) — clearly separate from neon-node-graph
      return (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            background: `radial-gradient(circle at 50% 42%, rgba(255,79,216,0.28) 0%, rgba(255,140,66,0.12) 26%, transparent 56%), radial-gradient(circle at 80% 78%, rgba(41,227,255,0.22) 0%, transparent 45%)`,
          }}
        />
      );
    }
    return (
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background: `radial-gradient(circle at 50% 56%, ${t.colors.soft} 0%, transparent 56%), radial-gradient(circle at 22% 24%, ${t.colors.soft2} 0%, transparent 44%)`,
        }}
      />
    );
  }
  if (pack.family === "3d") {
    const floorGlow = accentOverride === "warn" ? "rgba(255,122,89,0.14)" : "rgba(40,224,130,0.14)";
    return (
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background: `radial-gradient(ellipse 85% 42% at 50% 16%, ${t.colors.soft} 0%, transparent 64%), radial-gradient(ellipse 60% 18% at 50% 76%, ${floorGlow} 0%, transparent 70%), linear-gradient(180deg, ${t.colors.bg} 0%, ${t.colors.bg2 ?? t.colors.bg} 100%)`,
        }}
      />
    );
  }
  if (pack.family === "paper") {
    // Keep collage paper scraps strictly inside visual area below the headline so they never collide with text
    return (
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden" }}>
        <div style={{ position: "absolute", left: area.x - 20, top: visualBox.y + 36, width: area.w * 0.42, height: 190, background: t.colors.soft, transform: `rotate(-3deg) translateX(${drift * 0.35}px)`, boxShadow: "4px 6px 0 rgba(23,22,27,0.18)" }} />
        <div style={{ position: "absolute", left: area.x + area.w * 0.56, top: visualBox.y + visualBox.h - 210, width: area.w * 0.38, height: 170, background: t.colors.soft2, transform: `rotate(2.5deg) translateX(${-drift * 0.35}px)`, boxShadow: "4px 6px 0 rgba(23,22,27,0.18)" }} />
      </div>
    );
  }
  if (pack.family === "editorial") {
    const headerH = Math.min(148, Math.max(20, area.y - 24));
    const discSize = Math.round(headerH * 0.54);
    const stacked = visualBox.y > headlineBox.y + headlineBox.h - 4;
    return (
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden" }}>
        {t.decor !== false ? (
          <>
            <div style={{ position: "absolute", left: 0, top: 0, width: "100%", height: headerH, background: t.colors.accent }} />
            {discSize >= 20 ? (
              <div style={{ position: "absolute", right: 72, top: Math.round((headerH - discSize) / 2), width: discSize, height: discSize, borderRadius: 999, background: t.colors.accent2 }} />
            ) : null}
          </>
        ) : null}
        {stacked ? (
          <div style={{ position: "absolute", left: area.x, top: dividerY, width: area.w, height: t.decor !== false ? 4 : 2, background: t.colors.ink, opacity: t.decor !== false ? 0.85 : 0.16 }} />
        ) : null}
      </div>
    );
  }
  if (pack.family === "kinetic") {
    if (pack.id === "bouncy") {
      // Clean hand-drawn marker accent bar above headline, tinted semantically to match the beat's focal tone
      const barCol = accentOverride && accentOverride !== "warn" ? accentOverride : t.colors.accent;
      const bouncyDivY = visualBox.y - 6;
      return (
        <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <path d={`M ${area.x} ${area.y - 16} Q ${area.x + 120} ${area.y - 26} ${area.x + 240} ${area.y - 14}`} stroke={barCol} strokeWidth={8} strokeLinecap="round" fill="none" />
          <path d={`M ${area.x} ${bouncyDivY} Q ${area.x + area.w * 0.5} ${bouncyDivY - 8} ${area.x + area.w} ${bouncyDivY + 4}`} stroke={t.colors.ink} strokeOpacity={0.22} strokeWidth={4} strokeLinecap="round" strokeDasharray="14 10" fill="none" />
        </svg>
      );
    }
    // Bold kinetic: crisp angled high-contrast accent bar + halftone corner dot pattern, zero muddy squares
    return t.decor !== false ? (
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: "100%", height: 18, background: t.colors.accent }} />
        <div style={{ position: "absolute", left: area.x, top: area.y - 20, width: 160, height: 12, background: t.colors.accent2 }} />
        <div style={{ position: "absolute", left: area.x, top: dividerY, width: area.w, height: 4, background: t.colors.accent, opacity: 0.35 }} />
      </div>
    ) : null;
  }
  if (pack.family === "format") {
    if (pack.id === "shorts-quiz") {
      return (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            background: "repeating-linear-gradient(135deg, rgba(255,255,255,0.08) 0 28px, transparent 28px 56px), radial-gradient(circle at 50% 20%, rgba(255,237,213,0.18), transparent 60%)",
          }}
        />
      );
    }
    if (pack.id === "shorts-recipe") {
      return (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            background:
              "radial-gradient(ellipse 80% 55% at 50% 48%, rgba(255,215,140,0.16) 0%, transparent 65%), repeating-linear-gradient(90deg, rgba(45,20,4,0.14) 0 3px, rgba(160,104,48,0.06) 3px 90px, rgba(255,220,165,0.04) 90px 180px)",
          }}
        />
      );
    }
    if (pack.id === "shorts-market-tape") {
      return (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            background: "radial-gradient(circle at 18% 58%, rgba(34,197,94,0.12) 0%, transparent 46%), radial-gradient(circle at 82% 62%, rgba(239,68,68,0.16) 0%, transparent 50%)",
          }}
        />
      );
    }
    if (pack.id === "shorts-top5" || pack.id === "shorts-leaderboard") {
      return (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            background: `radial-gradient(circle at 50% 28%, ${t.colors.soft} 0%, transparent 62%)`,
          }}
        />
      );
    }
    return null;
  }
  if (pack.family === "tech") {
    return (
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <div style={{ position: "absolute", left: area.x, top: dividerY, width: area.w, height: 2, background: t.colors.accent, opacity: 0.5 }} />
      </div>
    );
  }
  if (t.decor === false) return null;
  return (
    <>
      <div style={{ position: "absolute", left: area.x - 120, top: visualBox.y - 40, transform: `translateX(${drift}px)`, willChange: "transform" }}>
        <Circle radius={Math.min(260, area.w * 0.3)} fill={t.colors.soft} />
      </div>
      <div style={{ position: "absolute", left: area.x + area.w - 160, top: visualBox.y + visualBox.h * 0.55, transform: `translateX(${-drift}px)`, willChange: "transform" }}>
        <Circle radius={Math.min(130, area.w * 0.15)} fill={t.colors.soft2} />
      </div>
    </>
  );
};

const SCENE_3D_STAGE: Record<string, { bg: string; gradient: string; ink: string }> = {
  "globe-arcs": { bg: "#060D1E", gradient: "radial-gradient(circle at 50% 56%, #0D2247 0%, #060D1E 74%)", ink: "#F8FAFC" },
  "exploded-view": { bg: "#EFF4FA", gradient: "linear-gradient(180deg, #F8FAFC 0%, #E2E8F0 100%)", ink: "#0F172A" },
  "data-city": { bg: "#070C1B", gradient: "radial-gradient(circle at 50% 62%, #131F42 0%, #070C1B 74%)", ink: "#F8FAFC" },
  "size-lineup": { bg: "#F4F7FB", gradient: "linear-gradient(180deg, #F8FAFC 0%, #E2E8F0 100%)", ink: "#0F172A" },
  "iso-cutaway": { bg: "#F7EFE0", gradient: "linear-gradient(180deg, #FDF8EE 0%, #EFE1C6 100%)", ink: "#1C1917" },
  "product-turntable": { bg: "#0A0E17", gradient: "radial-gradient(circle at 50% 54%, #262018 0%, #0A0E17 72%)", ink: "#F8FAFC" },
  "clay-diorama": { bg: "#FEF0D8", gradient: "linear-gradient(180deg, #FFF6E6 0%, #FDE2B8 100%)", ink: "#1C1917" },
  "low-poly-atlas": { bg: "#E5F2F8", gradient: "linear-gradient(180deg, #F0F9FF 0%, #CFE6F3 100%)", ink: "#0F172A" },
  "physics-toybox": { bg: "#FEF4A8", gradient: "linear-gradient(180deg, #FEF9C3 0%, #FDE047 100%)", ink: "#0F172A" },
  "veos-diorama": { bg: "#080E1C", gradient: "radial-gradient(circle at 50% 58%, #162547 0%, #080E1C 74%)", ink: "#F8FAFC" },
  "glass-icons": { bg: "#EEF2FF", gradient: "linear-gradient(160deg, #E0F2FE 0%, #F3E8FF 55%, #FFE4E6 100%)", ink: "#0F172A" },
  "bio-glow": { bg: "#14060A", gradient: "radial-gradient(circle at 50% 55%, #450A14 0%, #14060A 74%)", ink: "#FFF1F2" },
  "cosmic-scale": { bg: "#040714", gradient: "radial-gradient(circle at 62% 52%, #291807 0%, #060B1E 54%, #02040A 100%)", ink: "#F8FAFC" },
  "deep-layers": { bg: "#EBF4F8", gradient: "linear-gradient(180deg, #E0F2FE 0%, #F5EFE6 100%)", ink: "#0F172A" },
  "synth-grid": { bg: "#0D061C", gradient: "linear-gradient(180deg, #1E0B3B 0%, #0B0517 70%)", ink: "#FAF5FF" },
};

export const BeatView: React.FC<{ beat: Beat; words: WordTime[]; pack: Pack; area: Box; qa?: boolean }> = ({ beat, words, pack, area, qa = false }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = pack.tokens;
  const scene3dPart = beat.parts.find((p) => p.part === "scene-3d");
  const scene3dPreset = typeof scene3dPart?.props?.preset === "string" ? scene3dPart.props.preset : undefined;
  const stage3d = scene3dPreset ? SCENE_3D_STAGE[scene3dPreset] : undefined;
  const rel = words
    .filter((w) => w.s >= beat.from - 1e-6 && w.s < beat.to - 1e-6)
    .map((w) => ({ w: w.w, s: +(w.s - beat.from).toFixed(3), e: +(w.e - beat.from).toFixed(3) }));
  const text = rel.length ? rel.map((w) => w.w).join(" ") : (beat.headline?.text ?? "");
  const R = regions(beat.layout, area, text, t);
  const scale = beat.style?.headlineScale ?? 1;
  const headlineSize = scale === 1 ? R.headlineSize : Math.max(t.type.minText, Math.min(Math.round(R.headlineSize * scale), Math.floor(R.headline.h / 1.12)));
  const visualBox = beat.style?.offsetY ? { ...R.visual, y: R.visual.y + beat.style.offsetY } : R.visual;
  const tex = textureStyle(t.texture, pack.family);
  const tf = Math.max(1, pack.motion.transitionFrames);
  const tp = beat.transition_in === "cut" ? 1 : interpolate(frame, [0, tf], [0, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const push = beat.camera?.move === "push-in" ? interpolate(frame, [0, durationInFrames], [1, 1 + pack.motion.cameraPush]) : 1;
  const drift = interpolate(frame, [0, durationInFrames], [0, 24]);
  const isPainHighlight = /\b(stuck|problem|fail|slow|lost|error|zero|broken)\b/i.test(beat.headline?.highlight ?? "");
  const isPositiveContrast = beat.parts.some((p) => p.part === "compare-split");
  const emColor =
    isPainHighlight && pack.family === "blueprint"
      ? "#FFB8B8"
      : isPainHighlight && pack.family === "3d"
      ? "#FF7A59"
      : isPositiveContrast && pack.id === "bouncy"
      ? "#0B7A5E"
      : t.colors.accentText ?? t.colors.accent;
  const emUnderline =
    pack.family === "blueprint"
      ? undefined
      : t.emphasis.underline
      ? isPositiveContrast && pack.id === "bouncy"
        ? t.colors.accent2
        : t.colors.accent
      : undefined;
  const backdropAccent = isPositiveContrast && pack.id === "bouncy" ? t.colors.accent2 : isPainHighlight && pack.family === "3d" ? "warn" : undefined;
  return (
    <AbsoluteFill data-beat-root style={{ backgroundColor: stage3d ? stage3d.bg : t.colors.bg, backgroundImage: stage3d?.gradient }}>
      {tex && !stage3d ? <AbsoluteFill style={{ ...tex, pointerEvents: "none" }} /> : null}
      {!stage3d ? <FamilyBackdrop pack={pack} area={area} visualBox={visualBox} headlineBox={R.headline} drift={drift} accentOverride={backdropAccent} /> : null}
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
              color: stage3d ? stage3d.ink : t.colors.ink,
              letterSpacing: t.type.letterSpacing,
              uppercase: t.type.uppercase,
              entry: pack.motion.entry,
              emphasis: {
                font: t.emphasis.useEmphasisFont ? t.fonts.emphasis : undefined,
                italic: t.emphasis.italic,
                weight: t.emphasis.useEmphasisFont ? 400 : undefined,
                color: emColor,
                underline: emUnderline,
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
