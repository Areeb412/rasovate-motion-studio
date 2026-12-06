import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { PartProps } from "../../core";

type Props = { label: string; at?: number };

export const Part: React.FC<PartProps<Props>> = ({ props, tokens, motion, box }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - Math.round((props.at ?? 0) * fps), fps, config: motion.spring });
  return (
    <div style={{ position: "absolute", left: box.x + box.w / 2 - 260, top: box.y + box.h / 2 - 90, width: 520, height: 180, borderRadius: tokens.radius, background: tokens.colors.accent, display: "grid", placeItems: "center", transform: `translateY(${(1 - p) * 60}px)`, opacity: Math.min(1, p * 1.5), willChange: "transform" }}>
      <span data-text-slot="badge-label" style={{ fontFamily: tokens.fonts.display, fontWeight: 800, fontSize: tokens.type.label * 1.6, color: tokens.colors.surface }}>
        {props.label}
      </span>
    </div>
  );
};
