// B1 spike beat 1: flat illustrated (ReelFactory-promo class). Reuse: lucide-react icons, @remotion/shapes, remotion spring/interpolate.
// Cost notes: moving parts are compositor layers (will-change: transform) and move by transform, not layout; shadow blurs kept small.
import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { Circle } from "@remotion/shapes";
import { CalendarDays, PenLine, Clapperboard, TriangleAlert } from "lucide-react";
import { KineticHeadline } from "../parts/KineticHeadline";
import { WordTime, wordFrame, bare } from "../../plan/words";
import { SPIKE_ZONES as Z } from "./zones";

const C = { bg: "#F7F4EE", ink: "#1C2140", blue: "#2E5BFF", blueSoft: "#DCE5FF", coral: "#FF6A55", coralSoft: "#FFE1DB", white: "#FFFFFF" };

const at = (words: WordTime[], token: string, fps: number, fallback: number) => {
  const w = words.find((x) => bare(x.w) === token);
  return w ? wordFrame(w.s, fps) : fallback;
};

const Card: React.FC<{ start: number; y: number; color: string; soft: string; children: React.ReactNode; progress: number }> = ({ start, y, color, soft, children, progress }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - start, fps, config: { damping: 14, stiffness: 160 } });
  return (
    <div
      style={{
        position: "absolute", left: 520, top: y, width: 380, height: 150, borderRadius: 32, background: C.white,
        boxShadow: "0 10px 22px rgba(28,33,64,0.10)", willChange: "transform", display: "flex", alignItems: "center", gap: 26, padding: "0 30px",
        transform: `translateX(${(1 - p) * -160}px) scale(${0.7 + 0.3 * p})`, opacity: frame < start ? 0 : Math.min(1, p * 1.5),
      }}
    >
      <div style={{ width: 92, height: 92, borderRadius: 24, background: soft, display: "grid", placeItems: "center", color }}>{children}</div>
      <div style={{ flex: 1, position: "relative" }}>
        <div style={{ height: 16, borderRadius: 8, background: "#E9E6F0", width: "90%" }} />
        <div style={{ position: "absolute", top: 0, height: 16, borderRadius: 8, background: color, width: `${Math.round(90 * progress)}%` }} />
        <div style={{ height: 14, borderRadius: 7, background: "#EFEDF3", width: "60%", marginTop: 18 }} />
      </div>
    </div>
  );
};

export const FlatBeat: React.FC<{ words: WordTime[]; emphasis: string }> = ({ words, emphasis }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const fPost = at(words, "post", fps, 12);
  const fEvery = at(words, "every", fps, 20);
  const fDay = at(words, "day", fps, 28);
  const fStuck = at(words, "stuck", fps, 90);
  const phoneIn = spring({ frame: frame - 2, fps, config: { damping: 16, stiffness: 120 } });
  // Progress bars fill, then stall at "stuck".
  const fill = (start: number) => interpolate(frame, [start + 6, fStuck], [0.1, 0.62], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const alert = spring({ frame: frame - fStuck, fps, config: { damping: 9, stiffness: 200 } });
  const push = interpolate(frame, [0, durationInFrames], [1, 1.035]);
  const blobDrift = interpolate(frame, [0, durationInFrames], [0, 30]);
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <div style={{ position: "absolute", left: Z.content.x0, top: 270, width: Z.content.x1 - Z.content.x0 }}>
        <KineticHeadline
          words={words}
          emphasis={emphasis}
          maxWidth={840}
          style={{ font: "Inter", size: 92, weight: 800, color: C.ink, letterSpacing: -2, emphasis: { font: "Instrument Serif", italic: true, weight: 400, color: C.coral } }}
        />
      </div>
      {/* illustration layer only gets the slow push-in; text is never scaled */}
      <AbsoluteFill style={{ transform: `scale(${push})`, transformOrigin: "50% 60%", willChange: "transform" }}>
        <div style={{ position: "absolute", left: 60, top: 640, transform: `translateX(${blobDrift}px)`, willChange: "transform" }}>
          <Circle radius={230} fill={C.blueSoft} />
        </div>
        <div style={{ position: "absolute", left: 640, top: 1080, transform: `translateX(${-blobDrift}px)`, willChange: "transform" }}>
          <Circle radius={120} fill={C.coralSoft} />
        </div>
        <div
          style={{
            position: "absolute", left: 120, top: 640, width: 340, height: 660, borderRadius: 56, background: C.ink, padding: 14,
            transform: `translateY(${(1 - phoneIn) * 500}px) rotate(${(1 - phoneIn) * -8}deg)`, boxShadow: "0 18px 34px rgba(28,33,64,0.22)", willChange: "transform",
          }}
        >
          <div style={{ width: "100%", height: "100%", borderRadius: 44, background: `linear-gradient(160deg, ${C.blue}, #6C8CFF)`, position: "relative", overflow: "hidden" }}>
            <div style={{ position: "absolute", top: 22, left: "50%", width: 96, height: 26, marginLeft: -48, borderRadius: 13, background: C.ink }} />
            {[0, 1, 2, 3].map((i) => (
              <div key={i} style={{ position: "absolute", left: 28, right: 28, top: 90 + i * 128, height: 104, borderRadius: 22, background: "rgba(255,255,255,0.18)" }} />
            ))}
          </div>
        </div>
        <Card start={fPost} y={680} color={C.blue} soft={C.blueSoft} progress={fill(fPost)}>
          <CalendarDays size={52} strokeWidth={2.4} />
        </Card>
        <Card start={fEvery} y={860} color={C.coral} soft={C.coralSoft} progress={fill(fEvery)}>
          <PenLine size={52} strokeWidth={2.4} />
        </Card>
        <Card start={fDay} y={1040} color={C.blue} soft={C.blueSoft} progress={fill(fDay)}>
          <Clapperboard size={52} strokeWidth={2.4} />
        </Card>
        <div
          style={{
            position: "absolute", left: 790, top: 600, width: 120, height: 120, borderRadius: 60, background: C.coral, color: C.white,
            display: "grid", placeItems: "center", boxShadow: "0 8px 18px rgba(255,106,85,0.35)", willChange: "transform",
            transform: `scale(${frame < fStuck ? 0 : alert}) rotate(${(1 - alert) * 25}deg)`,
          }}
        >
          <TriangleAlert size={60} strokeWidth={2.6} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
