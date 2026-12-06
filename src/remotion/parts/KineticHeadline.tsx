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

const RTL_RE = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;

export const KineticHeadline: React.FC<{
  words: WordTime[];
  emphasis?: string;
  style: HeadlineStyle;
  maxWidth: number;
  align?: "left" | "center";
  dir?: "ltr" | "rtl";
}> = ({ words, emphasis, style, maxWidth, align = "left", dir }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const emph = emphasis ? bare(emphasis) : null;
  const emphIdx = emph !== null ? words.map((w) => bare(w.w)).lastIndexOf(emph) : -1;
  const resolvedDir = dir ?? (words.some((w) => RTL_RE.test(w.w)) ? "rtl" : "ltr");
  const fontStack = `${style.font}, "Noto Sans Devanagari", "Noto Sans", sans-serif`;
  const emphFontStack = style.emphasis?.font ? `${style.emphasis.font}, "Noto Sans Devanagari", "Noto Sans", sans-serif` : undefined;
  // Prevent single-word widows on the final line by keeping the last two words together when they fit comfortably.
  const glueLastTwo =
    words.length >= 3 &&
    (words[words.length - 2].w.length + words[words.length - 1].w.length + 1) * (style.uppercase ? 0.65 : 0.58) * style.size < maxWidth * 0.88;
  const renderWord = (w: WordTime, i: number) => {
    const start = wordFrame(w.s, fps);
    const local = frame - start;
    const visible = local >= 0;
    const p = spring({ frame: local, fps, config: { damping: 18, stiffness: 180, mass: 0.6 } });
    const isEm = i === emphIdx;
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
          fontFamily: em ? emphFontStack : undefined,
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
  };
  return (
    <div
      dir={resolvedDir}
      data-text-slot="headline"
      style={{
        maxWidth,
        fontFamily: fontStack,
        fontSize: style.size,
        fontWeight: style.weight,
        color: style.color,
        lineHeight: style.lineHeight ?? 1.08,
        letterSpacing: style.letterSpacing ?? 0,
        textTransform: style.uppercase ? "uppercase" : "none",
        textAlign: resolvedDir === "rtl" && align === "left" ? "right" : align,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: align === "center" ? "center" : "flex-start",
        columnGap: style.size * 0.24,
      }}
    >
      {glueLastTwo ? (
        <>
          {words.slice(0, -2).map((w, i) => renderWord(w, i))}
          <span style={{ display: "inline-flex", columnGap: style.size * 0.24, whiteSpace: "nowrap" }}>
            {renderWord(words[words.length - 2], words.length - 2)}
            {renderWord(words[words.length - 1], words.length - 1)}
          </span>
        </>
      ) : (
        words.map((w, i) => renderWord(w, i))
      )}
    </div>
  );
};
