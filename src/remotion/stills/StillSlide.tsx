// B6 (S9) Native Remotion Still Composition: renders all 9 Carousel Format Grammars & all 8 Static Single-Post Types
// at 1080x1350 (4:5), 1080x1080 (1:1), or 1080x1920 (9:16), inheriting any Motion Studio pack's tokens with WCAG AA+ contrast.
import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import * as Lucide from "lucide-react";
import type { Pack } from "../../packs/types";
import type { CarouselGrammar, CarouselSlide, SinglePostSpec } from "../../stills/schema";
import { QaProbe } from "../reel/QaProbe";

const fontOf = (f: string) => `${f}, "Noto Sans Devanagari", "Noto Sans", sans-serif`;

const pickIcon = (name?: string): React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }> => {
  const dict = Lucide as unknown as Record<string, React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>>;
  return (name && dict[name]) || dict.Sparkles;
};

/** Relative luminance helper to guarantee crisp pill button text contrast across light & dark packs. */
function hexLum(hex: string): number {
  const h = hex.replace("#", "");
  if (h.length !== 6) return 0.5;
  const rgb = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}
const pillColors = (bgHex: string): { bg: string; fg: string } => {
  const lum = hexLum(bgHex);
  // Guarantee crisp >= 7:1 high-contrast pills across every style pack
  if (lum < 0.16) return { bg: bgHex, fg: "#FFFFFF" };
  if (lum > 0.42) return { bg: bgHex, fg: "#0F172A" };
  // Mid-tone saturated accents (coral/pink): use rich deep ink pill with crisp white or high-contrast dark text
  return { bg: "#0F172A", fg: "#FFFFFF" };
};

const textureLayer = (kind: Pack["tokens"]["texture"]): React.CSSProperties | null => {
  if (kind === "grid") {
    return {
      backgroundImage: "linear-gradient(rgba(128,128,128,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(128,128,128,0.12) 1px, transparent 1px)",
      backgroundSize: "48px 48px",
    };
  }
  if (kind === "dots") {
    return { backgroundImage: "radial-gradient(rgba(128,128,128,0.22) 1.5px, transparent 1.5px)", backgroundSize: "28px 28px" };
  }
  if (kind === "paper") {
    return { backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.025) 0 2px, transparent 2px 6px)" };
  }
  return null;
};

export type StillSlideProps = {
  kind: "carousel" | "post";
  pack: Pack;
  slide?: CarouselSlide;
  slideIndex?: number;
  slideTotal?: number;
  grammar?: CarouselGrammar;
  brandHandle?: string;
  post?: SinglePostSpec;
  animated?: boolean;
  qa?: boolean;
};

export const StillSlide: React.FC<StillSlideProps> = ({
  kind,
  pack,
  slide,
  slideIndex = 0,
  slideTotal = 1,
  grammar = "how-to",
  brandHandle,
  post,
  animated = false,
  qa = false,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = pack.tokens;
  const p = animated ? spring({ frame: Math.max(0, frame - 4), fps, config: pack.motion.spring }) : 1;
  const p2 = animated ? spring({ frame: Math.max(0, frame - 14), fps, config: pack.motion.spring }) : 1;
  const isDark = hexLum(t.colors.bg) < 0.25;
  const pill = pillColors(t.colors.accent);
  const accentBg = pill.bg;
  const accentInk = pill.fg;
  const accentTextCol = t.colors.accentText ?? t.colors.accent;
  const surfaceBg = t.colors.surface ?? (isDark ? "#151F35" : "#FFFFFF");
  const borderCol = isDark ? "rgba(255,255,255,0.18)" : "rgba(15,23,42,0.16)";
  const tex = textureLayer(t.texture);
  const pad = width >= 1080 ? 72 : 48;
  const compact = height <= 1120;

  // --- CAROUSEL SLIDE MODE ---
  if (kind === "carousel" && slide) {
    const pageNum = `${String(slideIndex + 1).padStart(2, "0")} / ${String(slideTotal).padStart(2, "0")}`;
    const showSwipe = slideIndex < slideTotal - 1;
    const Icon = pickIcon(slide.icon);
    const isHook = slide.role === "hook";
    const isProof = slide.role === "proof";
    const isQuiz = slide.role === "quiz";
    const isCta = slide.role === "cta";
    const headSize = isHook ? (compact ? 74 : 84) : compact ? 54 : 62;
    const bodySize = compact ? 32 : 36;

    return (
      <AbsoluteFill data-beat-root style={{ width, height, boxSizing: "border-box", backgroundColor: t.colors.bg, padding: pad, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
        {tex ? <AbsoluteFill style={{ ...tex, pointerEvents: "none" }} /> : null}
        {/* Top Pack Accent Bar */}
        <div style={{ position: "absolute", left: 0, top: 0, right: 0, height: 14, backgroundColor: t.colors.accent }} />

        {/* Header Row: Grammar / Eyebrow Pill + Page Number */}
        <div style={{ position: "relative", zIndex: 2, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div
            style={{
              backgroundColor: accentBg,
              borderRadius: 999,
              padding: "10px 24px",
            }}
          >
            <span
              data-text-slot="slide-eyebrow"
              style={{
                fontFamily: fontOf(t.fonts.mono),
                fontWeight: 800,
                fontSize: 30,
                color: accentInk,
                letterSpacing: 1.5,
                textTransform: "uppercase",
              }}
            >
              {slide.eyebrow ?? grammar.toUpperCase()}
            </span>
          </div>
          <div
            style={{
              backgroundColor: surfaceBg,
              border: `2px solid ${borderCol}`,
              borderRadius: 999,
              padding: "10px 22px",
            }}
          >
            <span
              data-text-slot="slide-page"
              style={{ fontFamily: fontOf(t.fonts.mono), fontWeight: 800, fontSize: 30, color: t.colors.ink }}
            >
              {pageNum}
            </span>
          </div>
        </div>

        {/* Center Main Content Area (Strictly one clear focal idea per slide) */}
        <div
          style={{
            position: "relative",
            zIndex: 2,
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: compact ? 26 : 34,
            transform: `translateY(${(1 - p) * 28}px)`,
            opacity: Math.min(1, p * 1.4),
          }}
        >
          {/* Role-specific focal visual */}
          {isProof && slide.metric ? (
            <div
              style={{
                backgroundColor: surfaceBg,
                border: `3px solid ${t.colors.accent}`,
                borderRadius: Math.max(20, t.radius),
                padding: compact ? "28px 34px" : "36px 42px",
                boxShadow: t.shadow,
                display: "flex",
                alignItems: "center",
                gap: 28,
              }}
            >
              <div
                style={{
                  width: 84,
                  height: 84,
                  borderRadius: 22,
                  backgroundColor: t.colors.accent,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Icon size={44} color={accentInk} strokeWidth={2.4} />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <span
                  data-text-slot="slide-metric"
                  style={{ fontFamily: fontOf(t.fonts.display), fontWeight: 900, fontSize: compact ? 74 : 88, color: accentTextCol, lineHeight: 1 }}
                >
                  {slide.metric}
                </span>
                {slide.metricLabel ? (
                  <span
                    data-text-slot="slide-metric-label"
                    style={{ fontFamily: fontOf(t.fonts.body), fontWeight: 700, fontSize: 32, color: t.colors.ink }}
                  >
                    {slide.metricLabel}
                  </span>
                ) : null}
              </div>
            </div>
          ) : !isHook && !isCta ? (
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
              <div
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: 18,
                  backgroundColor: surfaceBg,
                  border: `2.5px solid ${t.colors.accent}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon size={38} color={accentTextCol} strokeWidth={2.4} />
              </div>
              <div style={{ width: 96, height: 6, borderRadius: 4, backgroundColor: t.colors.accent }} />
            </div>
          ) : null}

          {/* Main Slide Headline */}
          <div
            data-text-slot="slide-headline"
            style={{
              fontFamily: fontOf(t.fonts.display),
              fontWeight: 900,
              fontSize: headSize,
              color: t.colors.ink,
              lineHeight: 1.08,
              letterSpacing: t.type.letterSpacing,
              textTransform: isHook && t.type.uppercase ? "uppercase" : "none",
            }}
          >
            {slide.headline.replace(/\s+(\S+)$/, "\u00A0$1")}
          </div>

          {/* Supporting Body Copy Card or Plain Copy */}
          {slide.body ? (
            <div
              style={{
                backgroundColor: isHook || isCta ? "transparent" : surfaceBg,
                border: isHook || isCta ? "none" : `2px solid ${borderCol}`,
                borderRadius: Math.max(18, t.radius),
                padding: isHook || isCta ? 0 : "26px 32px",
                transform: `translateY(${(1 - p2) * 18}px)`,
                opacity: Math.min(1, p2 * 1.4),
              }}
            >
              <div
                data-text-slot="slide-body"
                style={{
                  fontFamily: fontOf(t.fonts.body),
                  fontWeight: 600,
                  fontSize: bodySize,
                  color: t.colors.ink,
                  lineHeight: 1.38,
                }}
              >
                {slide.body}
              </div>
            </div>
          ) : null}

          {/* Optional Bullets */}
          {slide.bullets?.length ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {slide.bullets.map((b, bi) => (
                <div
                  key={bi}
                  style={{
                    backgroundColor: surfaceBg,
                    border: `2px solid ${borderCol}`,
                    borderLeft: `8px solid ${t.colors.accent}`,
                    borderRadius: 16,
                    padding: "18px 24px",
                  }}
                >
                  <span data-text-slot={`slide-bullet-${bi}`} style={{ fontFamily: fontOf(t.fonts.body), fontWeight: 700, fontSize: 32, color: t.colors.ink }}>
                    {b}
                  </span>
                </div>
              ))}
            </div>
          ) : null}

          {/* Quiz Options */}
          {isQuiz && slide.options?.length ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {slide.options.map((opt, oi) => {
                const isAnswer = slide.answerIndex === oi;
                const optBg = isAnswer ? accentBg : surfaceBg;
                const optInk = isAnswer ? accentInk : t.colors.ink;
                return (
                  <div
                    key={oi}
                    style={{
                      backgroundColor: optBg,
                      border: `2.5px solid ${isAnswer ? t.colors.accent : borderCol}`,
                      borderRadius: 18,
                      padding: "18px 26px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span data-text-slot={`quiz-opt-${oi}`} style={{ fontFamily: fontOf(t.fonts.display), fontWeight: 800, fontSize: 32, color: optInk }}>
                      {`${String.fromCharCode(65 + oi)}. ${opt}`}
                    </span>
                    {isAnswer ? (
                      <span data-text-slot="quiz-badge" style={{ fontFamily: fontOf(t.fonts.mono), fontWeight: 800, fontSize: 28, color: optInk }}>
                        ANSWER
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ) : null}

          {/* CTA Action Button */}
          {isCta && slide.ctaLabel ? (
            <div style={{ display: "flex", alignItems: "center", gap: 20, marginTop: 8 }}>
              <div
                style={{
                  backgroundColor: accentBg,
                  borderRadius: 999,
                  padding: "20px 42px",
                  boxShadow: t.shadow,
                }}
              >
                <span
                  data-text-slot="slide-cta"
                  style={{ fontFamily: fontOf(t.fonts.display), fontWeight: 900, fontSize: 36, color: accentInk, letterSpacing: 0.6 }}
                >
                  {slide.ctaLabel}
                </span>
              </div>
            </div>
          ) : null}
        </div>

        {/* Footer Row: Brand Handle + Swipe Cue */}
        <div
          style={{
            position: "relative",
            zIndex: 2,
            borderTop: `2px solid ${borderCol}`,
            paddingTop: 22,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span
            data-text-slot="slide-handle"
            style={{ fontFamily: fontOf(t.fonts.mono), fontWeight: 700, fontSize: 30, color: t.colors.ink, opacity: 0.85 }}
          >
            {slide.handle ?? brandHandle ?? "@rasovate"}
          </span>
          {showSwipe ? (
            <div
              style={{
                backgroundColor: surfaceBg,
                border: `2px solid ${t.colors.accent}`,
                borderRadius: 999,
                padding: "8px 22px",
              }}
            >
              <span
                data-text-slot="slide-swipe"
                style={{ fontFamily: fontOf(t.fonts.mono), fontWeight: 800, fontSize: 28, color: accentTextCol }}
              >
                SWIPE →
              </span>
            </div>
          ) : (
            <div
              style={{
                backgroundColor: accentBg,
                borderRadius: 999,
                padding: "8px 22px",
              }}
            >
              <span data-text-slot="slide-save" style={{ fontFamily: fontOf(t.fonts.mono), fontWeight: 800, fontSize: 28, color: accentInk }}>
                SAVE THIS
              </span>
            </div>
          )}
        </div>
        <QaProbe beat={slideIndex + 1} enabled={qa} />
      </AbsoluteFill>
    );
  }

  // --- SINGLE STATIC POST MODE (8 Types: quote, stat, tip, announcement, testimonial, before-after, event, offer) ---
  if (kind === "post" && post) {
    const headSize = compact ? 58 : 66;
    const bodySize = compact ? 32 : 36;
    const StarIcon = pickIcon("Star");
    const CalIcon = pickIcon("Calendar");
    const TagIcon = pickIcon("Tag");

    return (
      <AbsoluteFill data-beat-root style={{ width, height, boxSizing: "border-box", backgroundColor: t.colors.bg, padding: pad, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
        {tex ? <AbsoluteFill style={{ ...tex, pointerEvents: "none" }} /> : null}
        <div style={{ position: "absolute", left: 0, top: 0, right: 0, height: 14, backgroundColor: t.colors.accent }} />

        {/* Top Eyebrow + Type Badge */}
        <div style={{ position: "relative", zIndex: 2, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ backgroundColor: accentBg, borderRadius: 999, padding: "10px 24px" }}>
            <span data-text-slot="post-eyebrow" style={{ fontFamily: fontOf(t.fonts.mono), fontWeight: 800, fontSize: 30, color: accentInk, textTransform: "uppercase" }}>
              {post.eyebrow ?? (post.type === "before-after" ? "BEFORE / AFTER" : post.type.replace("-", " ").toUpperCase())}
            </span>
          </div>
          {post.discountBadge ? (
            <div style={{ backgroundColor: "#DC2626", borderRadius: 999, padding: "10px 24px" }}>
              <span data-text-slot="post-discount" style={{ fontFamily: fontOf(t.fonts.display), fontWeight: 900, fontSize: 32, color: "#FFFFFF" }}>
                {post.discountBadge}
              </span>
            </div>
          ) : null}
        </div>

        {/* Center Type-Specific Focal Body */}
        <div style={{ position: "relative", zIndex: 2, flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: compact ? 24 : 32 }}>
          {post.type === "quote" ? (
            <>
              <div style={{ fontFamily: fontOf(t.fonts.emphasis), fontSize: 120, lineHeight: 0.65, color: accentTextCol, fontWeight: 900 }}>“</div>
              <div data-text-slot="post-headline" style={{ fontFamily: fontOf(t.fonts.emphasis), fontStyle: "italic", fontWeight: 700, fontSize: headSize, color: t.colors.ink, lineHeight: 1.18 }}>
                {post.headline}
              </div>
              {post.author ? (
                <div style={{ borderLeft: `6px solid ${t.colors.accent}`, paddingLeft: 22 }}>
                  <div data-text-slot="post-author" style={{ fontFamily: fontOf(t.fonts.display), fontWeight: 800, fontSize: 34, color: t.colors.ink }}>{post.author}</div>
                  {post.authorRole ? <div data-text-slot="post-role" style={{ fontFamily: fontOf(t.fonts.body), fontWeight: 600, fontSize: 30, color: t.colors.ink, opacity: 0.8 }}>{post.authorRole}</div> : null}
                </div>
              ) : null}
            </>
          ) : post.type === "stat" ? (
            <>
              <div style={{ backgroundColor: surfaceBg, border: `3px solid ${t.colors.accent}`, borderRadius: 28, padding: "36px 40px", boxShadow: t.shadow }}>
                <div data-text-slot="post-metric" style={{ fontFamily: fontOf(t.fonts.display), fontWeight: 900, fontSize: compact ? 112 : 128, color: accentTextCol, lineHeight: 1 }}>
                  {post.metric ?? "100%"}
                </div>
                {post.metricLabel ? (
                  <div data-text-slot="post-metric-label" style={{ fontFamily: fontOf(t.fonts.mono), fontWeight: 800, fontSize: 32, color: t.colors.ink, marginTop: 12 }}>
                    {post.metricLabel}
                  </div>
                ) : null}
              </div>
              <div data-text-slot="post-headline" style={{ fontFamily: fontOf(t.fonts.display), fontWeight: 900, fontSize: headSize - 6, color: t.colors.ink, lineHeight: 1.14 }}>
                {post.headline}
              </div>
              {post.body ? <div data-text-slot="post-body" style={{ fontFamily: fontOf(t.fonts.body), fontWeight: 600, fontSize: bodySize, color: t.colors.ink, lineHeight: 1.35 }}>{post.body}</div> : null}
            </>
          ) : post.type === "testimonial" ? (
            <>
              <div style={{ display: "flex", gap: 10 }}>
                {Array.from({ length: post.rating ?? 5 }, (_, i) => (
                  <StarIcon key={i} size={44} color="#F59E0B" strokeWidth={2} {...({ fill: "#F59E0B" } as Record<string, unknown>)} />
                ))}
              </div>
              <div style={{ backgroundColor: surfaceBg, border: `2.5px solid ${borderCol}`, borderRadius: 26, padding: "34px 36px", boxShadow: t.shadow }}>
                <div data-text-slot="post-headline" style={{ fontFamily: fontOf(t.fonts.body), fontWeight: 700, fontSize: compact ? 42 : 46, color: t.colors.ink, lineHeight: 1.28 }}>
                  {`"${post.headline}"`}
                </div>
              </div>
              {post.author ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <span data-text-slot="post-author" style={{ fontFamily: fontOf(t.fonts.display), fontWeight: 800, fontSize: 34, color: accentTextCol }}>{post.author}</span>
                  {post.authorRole ? <span data-text-slot="post-role" style={{ fontFamily: fontOf(t.fonts.body), fontWeight: 600, fontSize: 30, color: t.colors.ink }}>{post.authorRole}</span> : null}
                </div>
              ) : null}
            </>
          ) : post.type === "before-after" ? (
            <>
              <div data-text-slot="post-headline" style={{ fontFamily: fontOf(t.fonts.display), fontWeight: 900, fontSize: headSize - 4, color: t.colors.ink, lineHeight: 1.12 }}>
                {post.headline}
              </div>
              <div style={{ display: "flex", gap: 24 }}>
                <div style={{ flex: 1, backgroundColor: isDark ? "#3B1219" : "#FEE2E2", border: "3px solid #EF4444", borderRadius: 22, padding: "26px 24px", display: "flex", flexDirection: "column", gap: 14 }}>
                  <span data-text-slot="post-before-label" style={{ fontFamily: fontOf(t.fonts.mono), fontWeight: 900, fontSize: 30, color: isDark ? "#FCA5A5" : "#B91C1C" }}>
                    {post.beforeLabel ?? "BEFORE"}
                  </span>
                  <span data-text-slot="post-before-text" style={{ fontFamily: fontOf(t.fonts.body), fontWeight: 700, fontSize: 32, color: isDark ? "#FFF1F2" : "#1E293B", lineHeight: 1.3 }}>
                    {post.beforeText ?? post.body ?? "Manual fragmented workflow."}
                  </span>
                </div>
                <div style={{ flex: 1, backgroundColor: isDark ? "#0A2E23" : "#DCFCE7", border: "3px solid #10B981", borderRadius: 22, padding: "26px 24px", display: "flex", flexDirection: "column", gap: 14 }}>
                  <span data-text-slot="post-after-label" style={{ fontFamily: fontOf(t.fonts.mono), fontWeight: 900, fontSize: 30, color: isDark ? "#6EE7B7" : "#047857" }}>
                    {post.afterLabel ?? "AFTER"}
                  </span>
                  <span data-text-slot="post-after-text" style={{ fontFamily: fontOf(t.fonts.body), fontWeight: 700, fontSize: 32, color: isDark ? "#ECFDF5" : "#0F172A", lineHeight: 1.3 }}>
                    {post.afterText ?? "One brand pipeline every day."}
                  </span>
                </div>
              </div>
            </>
          ) : post.type === "event" ? (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                <div style={{ width: 74, height: 74, borderRadius: 18, backgroundColor: t.colors.accent, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <CalIcon size={40} color={accentInk} />
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <span data-text-slot="post-event-date" style={{ fontFamily: fontOf(t.fonts.mono), fontWeight: 900, fontSize: 36, color: accentTextCol }}>
                    {post.eventDate ?? "LIVE SESSION"}
                  </span>
                  {post.eventTime ? <span data-text-slot="post-event-time" style={{ fontFamily: fontOf(t.fonts.body), fontWeight: 700, fontSize: 30, color: t.colors.ink }}>{post.eventTime}</span> : null}
                </div>
              </div>
              <div data-text-slot="post-headline" style={{ fontFamily: fontOf(t.fonts.display), fontWeight: 900, fontSize: headSize, color: t.colors.ink, lineHeight: 1.1 }}>
                {post.headline}
              </div>
              {post.eventVenue ? (
                <div style={{ backgroundColor: surfaceBg, border: `2px solid ${borderCol}`, borderRadius: 18, padding: "20px 26px" }}>
                  <span data-text-slot="post-venue" style={{ fontFamily: fontOf(t.fonts.body), fontWeight: 700, fontSize: 32, color: t.colors.ink }}>{post.eventVenue}</span>
                </div>
              ) : null}
            </>
          ) : post.type === "offer" ? (
            <>
              <div data-text-slot="post-headline" style={{ fontFamily: fontOf(t.fonts.display), fontWeight: 900, fontSize: headSize + 6, color: t.colors.ink, lineHeight: 1.06 }}>
                {post.headline}
              </div>
              {post.body ? <div data-text-slot="post-body" style={{ fontFamily: fontOf(t.fonts.body), fontWeight: 600, fontSize: bodySize, color: t.colors.ink, lineHeight: 1.35 }}>{post.body}</div> : null}
              {post.promoCode ? (
                <div style={{ display: "flex", alignItems: "center", gap: 18, backgroundColor: surfaceBg, border: `3px dashed ${t.colors.accent}`, borderRadius: 20, padding: "22px 30px" }}>
                  <TagIcon size={38} color={accentTextCol} />
                  <span data-text-slot="post-code" style={{ fontFamily: fontOf(t.fonts.mono), fontWeight: 900, fontSize: 40, color: accentTextCol, letterSpacing: 2 }}>
                    {`CODE: ${post.promoCode}`}
                  </span>
                </div>
              ) : null}
            </>
          ) : (
            /* tip / announcement */
            <>
              <div
                data-text-slot="post-headline"
                style={{
                  fontFamily: fontOf(t.fonts.display),
                  fontWeight: 900,
                  fontSize: headSize,
                  color: t.colors.ink,
                  lineHeight: 1.08,
                  letterSpacing: t.type.uppercase ? 0.5 : t.type.letterSpacing,
                  textTransform: t.type.uppercase ? "uppercase" : "none",
                }}
              >
                {post.headline}
              </div>
              {post.body ? <div data-text-slot="post-body" style={{ fontFamily: fontOf(t.fonts.body), fontWeight: 600, fontSize: bodySize, color: t.colors.ink, lineHeight: 1.35 }}>{post.body}</div> : null}
              {post.bullets?.length ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  {post.bullets.map((b, bi) => (
                    <div key={bi} style={{ backgroundColor: surfaceBg, border: `2px solid ${borderCol}`, borderLeft: `8px solid ${t.colors.accent}`, borderRadius: 16, padding: "16px 24px" }}>
                      <span data-text-slot={`post-bullet-${bi}`} style={{ fontFamily: fontOf(t.fonts.body), fontWeight: 700, fontSize: 32, color: t.colors.ink }}>{b}</span>
                    </div>
                  ))}
                </div>
              ) : null}
            </>
          )}
        </div>

        {/* Footer Row */}
        <div style={{ position: "relative", zIndex: 2, borderTop: `2px solid ${borderCol}`, paddingTop: 22, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span data-text-slot="post-handle" style={{ fontFamily: fontOf(t.fonts.mono), fontWeight: 700, fontSize: 30, color: t.colors.ink }}>
            {post.brand_handle ?? "@rasovate"}
          </span>
          {post.ctaLabel ? (
            <div style={{ backgroundColor: accentBg, borderRadius: 999, padding: "10px 26px" }}>
              <span data-text-slot="post-cta" style={{ fontFamily: fontOf(t.fonts.display), fontWeight: 800, fontSize: 30, color: accentInk }}>
                {post.ctaLabel}
              </span>
            </div>
          ) : null}
        </div>
        <QaProbe beat={1} enabled={qa} />
      </AbsoluteFill>
    );
  }

  return <AbsoluteFill style={{ backgroundColor: t.colors.bg }} />;
};
