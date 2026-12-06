// The client's own media in a beat: a photo/screenshot (framed card or a cut-out that floats) or a muted clip.
import React from "react";
import { Img, OffthreadVideo, staticFile, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { PartProps } from "./core";

type Props = { src?: string; kind?: "image" | "video"; cutout?: boolean; at?: number; frame?: "card" | "phone" | "none" };

export const MediaPart: React.FC<PartProps<Props>> = ({ props, tokens, motion, box }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const start = Math.round((props.at ?? 0) * fps);
  const p = spring({ frame: frame - start, fps, config: motion.spring });
  if (!props.src) return null;
  const on = frame >= start;
  const cut = Boolean(props.cutout);
  const style = props.frame ?? (cut ? "none" : "card");
  const w = style === "phone" ? Math.min(box.h * 0.5, box.w * 0.6) : box.w * 0.92;
  const h = style === "phone" ? w * 2 : box.h * 0.92;
  const float = cut ? Math.sin(frame / 24) * 10 : 0;
  const inner =
    props.kind === "video" ? (
      <OffthreadVideo src={staticFile(props.src)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    ) : (
      <Img src={staticFile(props.src)} style={{ width: "100%", height: "100%", objectFit: cut ? "contain" : "cover" }} />
    );
  return (
    <div
      style={{
        position: "absolute", left: box.x + (box.w - w) / 2, top: box.y + (box.h - h) / 2, width: w, height: h,
        borderRadius: style === "none" ? 0 : style === "phone" ? w * 0.14 : tokens.radius, overflow: style === "none" ? "visible" : "hidden",
        boxShadow: style === "none" ? "none" : tokens.shadow, background: style === "phone" ? tokens.colors.ink : "transparent", padding: style === "phone" ? w * 0.04 : 0,
        opacity: on ? Math.min(1, p * 1.4) : 0, transform: `translateY(${(1 - p) * 70 + float}px)`, willChange: "transform",
      }}
    >
      <div style={{ width: "100%", height: "100%", borderRadius: style === "phone" ? w * 0.1 : 0, overflow: "hidden" }}>{inner}</div>
    </div>
  );
};
