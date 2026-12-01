// Word-by-word headline: each word lands on its spoken frame (QA: +-2 frames). Text is live HTML.
import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { WordTime, wordFrame, bare } from "../../plan/words";

export type HeadlineStyle = {
  font: string;
  size: number;
  weight: number;
  color: string;
  lineHeight?: number;
  letterSpacing?: number;
  uppercase?: boolean;
  emphasis?: { font?: string; italic?: boolean; color?: string; weight?: number; underline?: string };
  /** entry motion: rise (default) or pop */
  entry?: "rise" | "pop" | "type";
};

export const KineticHeadline: React.FC<{
  words: WordTime[];
  emphasis?: string;
  style: HeadlineStyle;
  maxWidth: number;
  align?: "left" | "center";
}> = ({ words, emphasis, style, maxWidth, align = "left" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const emph = emphasis ? bare(emphasis) : null;
  return (
    <div
      data-text-slot="headline"
      style={{
        maxWidth,
        fontFamily: style.font,
        fontSize: style.size,
        fontWeight: style.weight,
        color: style.color,
        lineHeight: style.lineHeight ?? 1.08,
        letterSpacing: style.letterSpacing ?? 0,
        textTransform: style.uppercase ? "uppercase" : "none",
        textAlign: align,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: align === "center" ? "center" : "flex-start",
        columnGap: style.size * 0.24,
      }}
    >
      {words.map((w, i) => {
        const start = wordFrame(w.s, fps);
        const local = frame - start;
        const visible = local >= 0;
        const p = spring({ frame: local, fps, config: { damping: 18, stiffness: 180, mass: 0.6 } });
        const isEm = emph !== null && bare(w.w) === emph;
        const em = isEm ? style.emphasis : undefined;
        const entry = style.entry ?? "rise";
        const transform =
          entry === "pop" ? `scale(${0.6 + 0.4 * p})` : entry === "type" ? "none" : `translateY(${(1 - p) * style.size * 0.35}px)`;
        return (
          <span
            key={i}
            data-word={w.w}
            data-word-start={start}
            style={{
              display: "inline-block",
              opacity: visible ? (entry === "type" ? 1 : Math.min(1, p * 1.6)) : 0,
              transform: visible ? transform : "none",
              fontFamily: em?.font ?? undefined,
              fontStyle: em?.italic ? "italic" : "normal",
              fontWeight: em?.weight ?? undefined,
              color: em?.color ?? undefined,
              textDecoration: em?.underline ? "underline" : "none",
              textDecorationColor: em?.underline,
              textDecorationThickness: em?.underline ? style.size * 0.07 : undefined,
              textUnderlineOffset: em?.underline ? style.size * 0.12 : undefined,
              transformOrigin: "50% 80%",
            }}
          >
            {w.w}
          </span>
        );
      })}
    </div>
  );
};
