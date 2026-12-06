// QA probe (doc 29 s7): during the real render, log every text element's box, font size, colour and visibility
// for this frame. Node collects these via onBrowserLog, so DOM QA costs no extra renders.
import React, { useLayoutEffect, useRef } from "react";
import { useCurrentFrame } from "remotion";

import { QA_TAG, type ProbeFrame, type ProbeText } from "./frames";

const visibleOpacity = (el: Element): number => {
  let o = 1;
  for (let e: Element | null = el; e; e = e.parentElement) {
    const cs = getComputedStyle(e);
    o *= Number(cs.opacity);
    if (cs.display === "none" || cs.visibility === "hidden") return 0;
  }
  return o;
};

const backgroundBehind = (el: Element): string => {
  for (let e: Element | null = el; e; e = e.parentElement) {
    const bg = getComputedStyle(e).backgroundColor;
    if (bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") return bg;
  }
  return "";
};

export const QaProbe: React.FC<{ beat: number; enabled: boolean }> = ({ beat, enabled }) => {
  const frame = useCurrentFrame();
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (!enabled || !ref.current) return;
    const root = ref.current.closest("[data-beat-root]") ?? document.body;
    const rootRect = root.getBoundingClientRect();
    const ox = rootRect.x;
    const oy = rootRect.y;
    const texts: ProbeText[] = [];
    root.querySelectorAll("[data-word],[data-text-slot]").forEach((el) => {
      if (el.hasAttribute("data-text-slot") && el.querySelector("[data-word]")) return; // container of words: words are logged one by one
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      texts.push({
        slot: el.getAttribute("data-text-slot") ?? "headline-word",
        text: (el.textContent ?? "").trim(),
        x: Math.round(r.x - ox), y: Math.round(r.y - oy), w: Math.round(r.width), h: Math.round(r.height),
        fontPx: parseFloat(cs.fontSize),
        color: el instanceof SVGElement ? cs.fill : cs.color,
        bg: backgroundBehind(el),
        opacity: +visibleOpacity(el).toFixed(3),
        wordStart: el.hasAttribute("data-word-start") ? Number(el.getAttribute("data-word-start")) : undefined,
      });
    });
    const out: ProbeFrame = { beat, f: frame, texts };
    console.log(QA_TAG + JSON.stringify(out));
  }, [frame, beat, enabled]);
  return <span ref={ref} style={{ display: "none" }} />;
};
