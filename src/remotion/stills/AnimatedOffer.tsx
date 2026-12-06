// B6 (S9) Animated Offer & Notion Part 6 Black Friday Post Composition (7 types):
// countdown | low-battery | spin-to-win | billboard | branded-bag | photo-pile | basket-fill
import React from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { Pack } from "../../packs/types";
import type { AnimatedOfferSpec } from "../../stills/schema";
import { QaProbe } from "../reel/QaProbe";

const fontOf = (f: string) => `${f}, "Noto Sans Devanagari", "Noto Sans", sans-serif`;

export type AnimatedOfferProps = {
  spec: AnimatedOfferSpec;
  pack: Pack;
  qa?: boolean;
};

export const AnimatedOffer: React.FC<AnimatedOfferProps> = ({ spec, pack, qa = false }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames, width, height } = useVideoConfig();
  const t = pack.tokens;
  const p = spring({ frame: Math.max(0, frame - 4), fps, config: pack.motion.spring });
  const prog = interpolate(frame, [0, Math.max(1, durationInFrames - 1)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const compact = height <= 1120;

  // High-contrast studio themes per animated offer type
  const bg =
    spec.type === "billboard"
      ? "#070B19"
      : spec.type === "low-battery"
      ? "#111114"
      : spec.type === "branded-bag"
      ? "#FAF5EE"
      : spec.type === "photo-pile"
      ? "#FEFCE8"
      : "#0D111D";
  const isLight = bg === "#FAF5EE" || bg === "#FEFCE8";
  const ink = isLight ? "#0F172A" : "#F8FAFC";
  const accent = spec.type === "low-battery" ? "#B91C1C" : spec.type === "branded-bag" ? "#92400E" : "#FACC15";
  const accentInk = spec.type === "low-battery" || spec.type === "branded-bag" ? "#FFFFFF" : "#0F172A";

  const secsElapsed = Math.floor(frame / fps);
  const cd = spec.countdown ?? { days: 0, hours: 11, mins: 59, secs: 58 };
  const totalSec = Math.max(0, cd.days * 86400 + cd.hours * 3600 + cd.mins * 60 + cd.secs - secsElapsed);
  const cdParts = [
    { v: String(Math.floor(totalSec / 86400)).padStart(2, "0"), l: "DAYS" },
    { v: String(Math.floor((totalSec % 86400) / 3600)).padStart(2, "0"), l: "HRS" },
    { v: String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0"), l: "MIN" },
    { v: String(totalSec % 60).padStart(2, "0"), l: "SEC" },
  ];

  const battPct = Math.max(3, Math.round(interpolate(prog, [0, 1], [spec.batteryStartPct, 4])));
  const battFlash = frame % 20 < 10 ? 1 : 0.72;

  const prizes = spec.wheelPrizes ?? ["10% OFF", "25% OFF", "FREE SHIP", "40% OFF", "15% OFF", "BOGO"];
  const sliceDeg = 360 / prizes.length;
  const targetDeg = 360 * 3 + (360 - (spec.winIndex % prizes.length) * sliceDeg - sliceDeg / 2);
  const wheelAngle = interpolate(prog, [0, 0.88, 1], [0, targetDeg, targetDeg], { easing: Easing.out(Easing.cubic) });

  const items = spec.items ?? ["Starter Kit", "Pro Pack", "Studio Pass", "Bonus Guide"];
  const wheelCols = ["#EF4444", "#F59E0B", "#10B981", "#3B82F6", "#8B5CF6", "#EC4899", "#06B6D4", "#F97316"];

  return (
    <AbsoluteFill
      data-beat-root
      style={{
        width,
        height,
        boxSizing: "border-box",
        backgroundColor: bg,
        padding: 64,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      {/* Top Eyebrow & Bold Offer Pill */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", zIndex: 2 }}>
        <div style={{ backgroundColor: isLight ? "#0F172A" : "#1E293B", border: `2px solid ${accent}`, borderRadius: 999, padding: "10px 24px" }}>
          <span data-text-slot="offer-brand" style={{ fontFamily: fontOf(t.fonts.mono), fontWeight: 800, fontSize: 30, color: "#FFFFFF" }}>
            {spec.eyebrow ?? spec.brand_name}
          </span>
        </div>
        <div style={{ backgroundColor: accent, borderRadius: 999, padding: "10px 26px" }}>
          <span data-text-slot="offer-badge" style={{ fontFamily: fontOf(t.fonts.display), fontWeight: 900, fontSize: 32, color: accentInk }}>
            {spec.offerBadge}
          </span>
        </div>
      </div>

      {/* Center Animated Hero Module */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", gap: compact ? 22 : 30, zIndex: 2 }}>
        {/* Headline */}
        <div
          data-text-slot="offer-headline"
          style={{
            fontFamily: fontOf(t.fonts.display),
            fontWeight: 900,
            fontSize: compact ? 56 : 66,
            color: ink,
            textAlign: "center",
            lineHeight: 1.06,
            transform: `translateY(${(1 - p) * 20}px)`,
            opacity: Math.min(1, p * 1.4),
          }}
        >
          {spec.headline}
        </div>

        {/* 1. COUNTDOWN WIDGET */}
        {spec.type === "countdown" ? (
          <div style={{ display: "flex", gap: 18, justifyContent: "center", width: "100%" }}>
            {cdParts.map((u, i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  backgroundColor: "#1E293B",
                  border: `3px solid ${i === 3 ? "#FACC15" : "#334155"}`,
                  borderRadius: 22,
                  padding: "28px 10px",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 8,
                  boxShadow: "0 16px 32px rgba(0,0,0,0.45)",
                }}
              >
                <span data-text-slot={`cd-val-${i}`} style={{ fontFamily: fontOf(t.fonts.mono), fontWeight: 900, fontSize: 64, color: i === 3 ? "#FDE047" : "#FFFFFF", lineHeight: 1 }}>
                  {u.v}
                </span>
                <span data-text-slot={`cd-lbl-${i}`} style={{ fontFamily: fontOf(t.fonts.mono), fontWeight: 700, fontSize: 28, color: "#94A3B8" }}>
                  {u.l}
                </span>
              </div>
            ))}
          </div>
        ) : null}

        {/* 2. LOW-BATTERY ALERT */}
        {spec.type === "low-battery" ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22, width: "100%" }}>
            <svg width={560} height={240} viewBox="0 0 560 240">
              <rect x={16} y={24} width={480} height={192} rx={30} fill="#18181B" stroke="#F8FAFC" strokeWidth={10} />
              <rect x={504} y={78} width={34} height={84} rx={12} fill="#F8FAFC" />
              {/* Draining red/amber energy bar */}
              <rect
                x={36}
                y={44}
                width={Math.max(36, (440 * battPct) / 100)}
                height={152}
                rx={16}
                fill={battPct <= 10 ? "#EF4444" : "#F59E0B"}
                opacity={battFlash}
              />
            </svg>
            <div style={{ backgroundColor: "#7F1D1D", border: "3px solid #EF4444", borderRadius: 18, padding: "14px 32px" }}>
              <span data-text-slot="batt-pct" style={{ fontFamily: fontOf(t.fonts.mono), fontWeight: 900, fontSize: 44, color: "#FEF2F2" }}>
                {`${battPct}% LEFT — ENDS TONIGHT`}
              </span>
            </div>
          </div>
        ) : null}

        {/* 3. SPIN TO WIN WHEEL (every slice label oriented right-side-up!) */}
        {spec.type === "spin-to-win" ? (
          <div style={{ position: "relative", width: compact ? 440 : 520, height: compact ? 440 : 520, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="100%" height="100%" viewBox="-230 -230 460 460">
              {/* Outer festive bulb ring */}
              <circle cx={0} cy={0} r={212} fill="#1E293B" stroke="#FACC15" strokeWidth={6} />
              {Array.from({ length: 16 }, (_, bi) => {
                const ba = (bi * 22.5 * Math.PI) / 180;
                return <circle key={bi} cx={Math.cos(ba) * 204} cy={Math.sin(ba) * 204} r={4.5} fill={bi % 2 === 0 ? "#FEF08A" : "#38BDF8"} />;
              })}
              <g transform={`rotate(${wheelAngle})`}>
                {prizes.map((pr, i) => {
                  const a0 = ((i * sliceDeg - 90) * Math.PI) / 180;
                  const a1 = (((i + 1) * sliceDeg - 90) * Math.PI) / 180;
                  const r = 192;
                  const d = `M 0 0 L ${Math.cos(a0) * r} ${Math.sin(a0) * r} A ${r} ${r} 0 0 1 ${Math.cos(a1) * r} ${Math.sin(a1) * r} Z`;
                  const midDeg = i * sliceDeg + sliceDeg / 2 - 90;
                  const worldDeg = ((midDeg + wheelAngle) % 360 + 360) % 360;
                  const flip = worldDeg > 90 && worldDeg < 270 ? 180 : 0;
                  return (
                    <g key={i}>
                      <path d={d} fill={wheelCols[i % wheelCols.length]} stroke="#0F172A" strokeWidth={4} />
                      <g transform={`rotate(${midDeg}) translate(112, 0) rotate(${flip})`}>
                        <text x={0} y={7} textAnchor="middle" fill="#FFFFFF" fontWeight={900} fontSize={21} fontFamily="Space Grotesk, sans-serif">
                          {pr}
                        </text>
                      </g>
                    </g>
                  );
                })}
                <circle cx={0} cy={0} r={36} fill="#0F172A" stroke="#FACC15" strokeWidth={6} />
                <circle cx={0} cy={0} r={14} fill="#FACC15" />
              </g>
              {/* Fixed golden pointer triangle clear of slice text */}
              <polygon points="0,-176 -20,-222 20,-222" fill="#FACC15" stroke="#0F172A" strokeWidth={5} />
            </svg>
          </div>
        ) : null}

        {/* 4. BILLBOARD TAKEOVER (grounded on night skyline with truss tower & floodlight halos) */}
        {spec.type === "billboard" ? (
          <div style={{ width: "100%", display: "flex", flexDirection: "column", alignItems: "center" }}>
            <svg width={820} height={92} viewBox="0 0 820 92">
              <defs>
                <linearGradient id="bb-beam1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#FEF08A" stopOpacity="0.02" />
                </linearGradient>
                <linearGradient id="bb-beam2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7DD3FC" stopOpacity="0.38" />
                  <stop offset="100%" stopColor="#7DD3FC" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              <polygon points="210,16 65,92 355,92" fill="url(#bb-beam1)" />
              <polygon points="610,16 465,92 755,92" fill="url(#bb-beam2)" />
              <line x1={210} y1={16} x2={210} y2={92} stroke="#475569" strokeWidth={5} />
              <line x1={610} y1={16} x2={610} y2={92} stroke="#475569" strokeWidth={5} />
              <rect x={182} y={4} width={56} height={18} rx={6} fill="#E2E8F0" stroke="#334155" strokeWidth={3} />
              <rect x={582} y={4} width={56} height={18} rx={6} fill="#E2E8F0" stroke="#334155" strokeWidth={3} />
            </svg>
            <div
              style={{
                width: "96%",
                backgroundColor: "#FACC15",
                border: "14px solid #334155",
                borderRadius: 16,
                padding: "52px 36px",
                boxShadow: "0 28px 64px rgba(0,0,0,0.7)",
                textAlign: "center",
              }}
            >
              <div data-text-slot="billboard-offer" style={{ fontFamily: fontOf(t.fonts.display), fontWeight: 900, fontSize: 92, color: "#0F172A", lineHeight: 1 }}>
                {spec.offerBadge}
              </div>
              <div data-text-slot="billboard-brand" style={{ fontFamily: fontOf(t.fonts.mono), fontWeight: 800, fontSize: 34, color: "#1E293B", marginTop: 16 }}>
                {`${spec.brand_name} · LIMITED TAKEOVER`}
              </div>
            </div>
            {/* Steel truss tower anchored cleanly into night skyline silhouette */}
            <svg width={820} height={190} viewBox="0 0 820 190">
              {/* Catwalk rail */}
              <rect x={50} y={0} width={720} height={10} fill="#475569" />
              {/* Center steel truss mast */}
              <rect x={378} y={10} width={64} height={160} fill="#1E293B" stroke="#475569" strokeWidth={4} />
              <line x1={380} y1={14} x2={440} y2={62} stroke="#64748B" strokeWidth={4} />
              <line x1={440} y1={14} x2={380} y2={62} stroke="#64748B" strokeWidth={4} />
              <line x1={380} y1={62} x2={440} y2={112} stroke="#64748B" strokeWidth={4} />
              <line x1={440} y1={62} x2={380} y2={112} stroke="#64748B" strokeWidth={4} />
              {/* Distant city skyline base */}
              <path d="M 0 190 L 0 135 L 75 135 L 75 108 L 145 108 L 145 142 L 220 142 L 220 118 L 310 118 L 310 146 L 510 146 L 510 114 L 610 114 L 610 138 L 710 138 L 710 105 L 820 105 L 820 190 Z" fill="#1E293B" />
              {/* Tiny glowing skyline windows */}
              {[95, 118, 244, 272, 535, 565, 738, 768].map((wx, wi) => (
                <rect key={wi} x={wx} y={126 + (wi % 2) * 14} width={12} height={10} fill="#FDE047" opacity={0.65} />
              ))}
            </svg>
          </div>
        ) : null}

        {/* 5. BRANDED BAG (Notion Part 6 — luxury boutique bag with grommets, tissue, hang-tag & floor shadow) */}
        {spec.type === "branded-bag" ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", transform: `translateY(${Math.sin(frame / 12) * -8}px)` }}>
            <svg width={520} height={540} viewBox="0 0 520 540">
              {/* Soft studio floor shadow */}
              <ellipse cx={260} cy={502} rx={185} ry={22} fill="#0F172A" opacity={0.14} />
              {/* Back woven handle */}
              <path d="M 185 170 C 185 68 335 68 335 170" fill="none" stroke="#78350F" strokeWidth={14} strokeLinecap="round" opacity={0.7} />
              {/* Layered crisp tissue paper folds */}
              <polygon points="108,165 176,84 248,165" fill="#FDE68A" stroke="#D97706" strokeWidth={2} />
              <polygon points="186,165 268,64 344,165" fill="#FFFBEB" stroke="#F59E0B" strokeWidth={2} />
              <polygon points="274,165 348,92 406,165" fill="#FCD34D" stroke="#D97706" strokeWidth={2} />
              {/* Luxury matte charcoal shopping bag front + 3D side gusset */}
              <polygon points="90,158 400,158 424,486 68,486" fill="#18181B" stroke="#D97706" strokeWidth={5} />
              <polygon points="400,158 424,486 456,458 428,144" fill="#27272A" stroke="#92400E" strokeWidth={3} />
              {/* Inner crease & top fold band */}
              <line x1={94} y1={194} x2={398} y2={194} stroke="#3F3F46" strokeWidth={3} />
              {/* Brass eyelet grommets + front rope handle */}
              <circle cx={182} cy={180} r={9} fill="#F59E0B" stroke="#78350F" strokeWidth={3} />
              <circle cx={312} cy={180} r={9} fill="#F59E0B" stroke="#78350F" strokeWidth={3} />
              <path d="M 182 180 C 182 72 312 72 312 180" fill="none" stroke="#B45309" strokeWidth={15} strokeLinecap="round" />
              {/* Gold foil monogram plaque */}
              <rect x={144} y={268} width={206} height={116} rx={14} fill="#27272A" stroke="#F59E0B" strokeWidth={4} />
              <text x={247} y={328} textAnchor="middle" fill="#FEF3C7" fontSize={32} fontWeight={900} fontFamily="Space Grotesk, sans-serif">
                {spec.brand_name}
              </text>
              <text x={247} y={360} textAnchor="middle" fill="#FBBF24" fontSize={18} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                STUDIO EDITION
              </text>
              {/* Dangling gold offer hang-tag */}
              <line x1={312} y1={180} x2={382} y2={244} stroke="#D97706" strokeWidth={3} />
              <g transform="translate(390, 250) rotate(12)">
                <rect x={-46} y={0} width={92} height={94} rx={12} fill="#F59E0B" stroke="#78350F" strokeWidth={3} />
                <circle cx={0} cy={14} r={5} fill="#FFFBEB" />
                <text x={0} y={58} textAnchor="middle" fill="#0F172A" fontSize={17} fontWeight={900} fontFamily="Space Grotesk, sans-serif">
                  {spec.offerBadge}
                </text>
              </g>
            </svg>
          </div>
        ) : null}

        {/* 6. PHOTO PILE (Notion Part 6 — 3 Polaroids populated with real mini graphic pack previews!) */}
        {spec.type === "photo-pile" ? (
          <div style={{ position: "relative", width: 880, height: compact ? 420 : 520 }}>
            {items.slice(0, 3).map((item, i) => {
              const cardP = spring({ frame: Math.max(0, frame - i * 10), fps, config: pack.motion.spring });
              const angle = (i - 1) * 9 * cardP;
              const tx = (i - 1) * 265 * cardP;
              const ty = (i === 1 ? -34 : 34) * cardP + (1 - cardP) * -120;
              return (
                <div
                  key={i}
                  style={{
                    position: "absolute",
                    left: "50%",
                    top: "50%",
                    width: 256,
                    backgroundColor: "#FFFFFF",
                    border: "4px solid #0F172A",
                    borderRadius: 16,
                    padding: "14px 14px 22px 14px",
                    boxShadow: "10px 14px 0 rgba(15,23,42,0.22)",
                    transform: `translate(-50%, -50%) translate(${tx}px, ${ty}px) rotate(${angle}deg)`,
                    opacity: Math.min(1, cardP * 1.5),
                  }}
                >
                  {/* Real crisp mini artwork inside each Polaroid */}
                  <div style={{ height: 204, borderRadius: 10, overflow: "hidden", marginBottom: 14, border: "2px solid #CBD5E1" }}>
                    {i === 0 ? (
                      <svg width="100%" height="100%" viewBox="0 0 220 204">
                        <rect width="220" height="204" fill="#0F172A" />
                        <rect x={16} y={18} width={188} height={24} rx={6} fill="#38BDF8" />
                        <rect x={16} y={54} width={120} height={14} rx={4} fill="#F8FAFC" />
                        <circle cx={110} cy={120} r={34} fill="#2563EB" stroke="#7DD3FC" strokeWidth={4} />
                        <polygon points="102,106 102,134 128,120" fill="#FFFFFF" />
                        <rect x={16} y={172} width={188} height={14} rx={7} fill="#1E293B" />
                        <rect x={16} y={172} width={118} height={14} rx={7} fill="#FACC15" />
                      </svg>
                    ) : i === 1 ? (
                      <svg width="100%" height="100%" viewBox="0 0 220 204">
                        <rect width="220" height="204" fill="#FDF2F8" />
                        <rect x={14} y={24} width={94} height={138} rx={10} fill="#FFFFFF" stroke="#EC4899" strokeWidth={4} />
                        <rect x={24} y={38} width={54} height={12} rx={6} fill="#EC4899" />
                        <rect x={24} y={62} width={72} height={14} rx={4} fill="#0F172A" />
                        <rect x={24} y={84} width={62} height={10} rx={4} fill="#64748B" />
                        <rect x={118} y={36} width={88} height={126} rx={10} fill="#1E1B4B" stroke="#F472B6" strokeWidth={4} />
                        <text x={162} y={108} textAnchor="middle" fill="#FDE047" fontSize={36} fontWeight={900} fontFamily="Space Grotesk, sans-serif">5x</text>
                        <rect x={14} y={174} width={192} height={14} rx={7} fill="#FBCFE8" />
                      </svg>
                    ) : (
                      <svg width="100%" height="100%" viewBox="0 0 220 204">
                        <rect width="220" height="204" fill="#ECFDF5" />
                        <rect x={14} y={16} width={90} height={82} rx={10} fill="#059669" />
                        <rect x={114} y={16} width={92} height={82} rx={10} fill="#0F172A" />
                        <rect x={14} y={108} width={192} height={80} rx={10} fill="#10B981" />
                        <circle cx={59} cy={57} r={18} fill="#FEF08A" />
                        <rect x={128} y={40} width={64} height={12} rx={4} fill="#34D399" />
                        <rect x={128} y={60} width={44} height={10} rx={4} fill="#F8FAFC" />
                        <rect x={30} y={136} width={120} height={16} rx={6} fill="#FFFFFF" />
                        <rect x={30} y={160} width={76} height={10} rx={4} fill="#064E3B" />
                      </svg>
                    )}
                  </div>
                  <div data-text-slot={`pile-item-${i}`} style={{ fontFamily: fontOf(t.fonts.display), fontWeight: 800, fontSize: 30, color: "#0F172A", textAlign: "center" }}>
                    {item}
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}

        {/* 7. BASKET FILL (Notion Part 6 — detailed twin-handle market basket with brand plaque & falling item pills) */}
        {spec.type === "basket-fill" ? (
          <div style={{ width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 16, width: "92%" }}>
              {items.slice(0, 4).map((item, i) => {
                const dropP = spring({ frame: Math.max(0, frame - i * 12), fps, config: { damping: 12, stiffness: 160 } });
                const cols = ["#38BDF8", "#F472B6", "#34D399", "#FBBF24"];
                return (
                  <div
                    key={i}
                    style={{
                      backgroundColor: cols[i % 4],
                      border: "3px solid #0F172A",
                      borderRadius: 18,
                      padding: "16px 26px",
                      boxShadow: "0 10px 22px rgba(0,0,0,0.35)",
                      transform: `translateY(${(1 - dropP) * -110}px) scale(${0.7 + 0.3 * dropP})`,
                      opacity: Math.min(1, dropP * 1.5),
                    }}
                  >
                    <span data-text-slot={`basket-item-${i}`} style={{ fontFamily: fontOf(t.fonts.display), fontWeight: 900, fontSize: 32, color: "#0F172A" }}>
                      {`+ ${item}`}
                    </span>
                  </div>
                );
              })}
            </div>
            {/* Detailed 3D Shopping Basket with twin arched handles, woven slats & center brand plaque */}
            <svg width={620} height={310} viewBox="0 0 620 310">
              <ellipse cx={310} cy={286} rx={220} ry={18} fill="#000000" opacity={0.45} />
              {/* Twin folding handles */}
              <path d="M 110 86 L 175 18 L 285 18" fill="none" stroke="#94A3B8" strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
              <path d="M 510 86 L 445 18 L 335 18" fill="none" stroke="#94A3B8" strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
              <rect x={255} y={8} width={110} height={20} rx={10} fill="#FACC15" stroke="#0F172A" strokeWidth={4} />
              {/* Top basket lip */}
              <rect x={46} y={76} width={528} height={28} rx={14} fill="#FACC15" stroke="#0F172A" strokeWidth={5} />
              {/* Tapered woven basket body */}
              <polygon points="74,104 546,104 494,274 126,274" fill="#1E293B" stroke="#FACC15" strokeWidth={7} />
              {[150, 214, 278, 342, 406, 470].map((x) => (
                <line key={x} x1={x} y1={116} x2={x + (x - 310) * -0.14} y2={260} stroke="#334155" strokeWidth={12} strokeLinecap="round" />
              ))}
              <line x1={96} y1={188} x2={524} y2={188} stroke="#FACC15" strokeWidth={5} opacity={0.55} />
              {/* Front brand badge plaque */}
              <rect x={210} y={148} width={200} height={68} rx={14} fill="#0F172A" stroke="#FACC15" strokeWidth={4} />
              <text x={310} y={193} textAnchor="middle" fill="#FEF08A" fontSize={28} fontWeight={900} fontFamily="Space Grotesk, sans-serif">
                {`${spec.offerBadge} PACK`}
              </text>
            </svg>
          </div>
        ) : null}
      </div>

      {/* Footer Promo Code + CTA Pill */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", zIndex: 2 }}>
        {spec.promoCode ? (
          <div style={{ backgroundColor: isLight ? "#FFFFFF" : "#1E293B", border: `3px dashed ${accent}`, borderRadius: 16, padding: "12px 26px" }}>
            <span data-text-slot="offer-code" style={{ fontFamily: fontOf(t.fonts.mono), fontWeight: 900, fontSize: 32, color: isLight ? "#0F172A" : "#FDE047" }}>
              {`CODE: ${spec.promoCode}`}
            </span>
          </div>
        ) : (
          <div />
        )}
        <div style={{ backgroundColor: accent, borderRadius: 999, padding: "14px 34px" }}>
          <span data-text-slot="offer-cta" style={{ fontFamily: fontOf(t.fonts.display), fontWeight: 900, fontSize: 34, color: accentInk }}>
            {spec.ctaLabel}
          </span>
        </div>
      </div>
      <QaProbe beat={1} enabled={qa} />
    </AbsoluteFill>
  );
};
