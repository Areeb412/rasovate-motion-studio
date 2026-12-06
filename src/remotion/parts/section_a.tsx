// B7 Dedicated Section A Showcase Part: authentic bespoke visual craft for:
// #27 Parchment Map | #30 Evidence Board | #31 Storybook | #32 Pixel Quest | #36 Tactics Board | #53 Stack Split
import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { PartProps } from "./core";

export type SectionATheme = "parchment-map" | "evidence-board" | "storybook" | "pixel-quest" | "tactics-board" | "stack-split";

const fontOf = (f: string) => `${f}, "Noto Sans Devanagari", "Noto Sans", sans-serif`;

export const SectionAStage: React.FC<
  PartProps<{ theme: SectionATheme; items?: string[]; subtitle?: string; metric?: string; at?: number }>
> = ({ props, tokens, motion, box }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const start = Math.round((props.at ?? 0.1) * fps);
  const p = spring({ frame: frame - start, fps, config: motion.spring });
  const on = frame >= start;
  const minText = Math.max(32, tokens.type.minText);
  const items = props.items ?? ["Item 1", "Item 2", "Item 3"];

  // 1. #27 PARCHMENT MAP
  if (props.theme === "parchment-map") {
    const dashOff = interpolate(p, [0, 1], [620, 0]);
    return (
      <div
        style={{
          position: "absolute",
          left: box.x,
          top: box.y,
          width: box.w,
          height: box.h,
          borderRadius: 24,
          overflow: "hidden",
          background: "radial-gradient(circle at 50% 45%, #F6E7C8 0%, #E7CE9D 68%, #C6A269 100%)",
          border: "4px solid #6B4423",
          boxShadow: "inset 0 0 60px rgba(107,68,35,0.35), 0 18px 38px rgba(0,0,0,0.22)",
          opacity: on ? Math.min(1, p * 1.5) : 0,
        }}
      >
        <svg width="100%" height="100%" viewBox="0 0 800 840" preserveAspectRatio="xMidYMid slice">
          {/* Decorative cartographic double ink border */}
          <rect x={24} y={24} width={752} height={792} fill="none" stroke="#6B4423" strokeWidth={3} strokeDasharray="16 8" opacity={0.65} />
          {/* Hand-inked mountain ridges */}
          <path d="M 90 290 L 145 210 L 195 290 M 165 290 L 225 195 L 285 290 M 520 530 L 580 445 L 645 530 M 595 530 L 650 465 L 705 530" fill="none" stroke="#7C512B" strokeWidth={4} strokeLinejoin="round" opacity={0.55} />
          {/* Wave ripples */}
          <path d="M 85 650 Q 115 634 145 650 T 205 650 M 530 175 Q 560 159 590 175 T 650 175" fill="none" stroke="#8C6239" strokeWidth={3} opacity={0.45} />
          {/* Vintage Compass Rose (top right) */}
          <g transform="translate(668, 128)">
            <circle cx={0} cy={0} r={54} fill="none" stroke="#6B4423" strokeWidth={3} />
            <polygon points="0,-52 12,-12 0,0 -12,-12" fill="#991B1B" />
            <polygon points="0,52 12,12 0,0 -12,12" fill="#6B4423" />
            <polygon points="52,0 12,12 0,0 12,-12" fill="#6B4423" />
            <polygon points="-52,0 -12,12 0,0 -12,-12" fill="#6B4423" />
            <text x={0} y={-60} textAnchor="middle" fill="#451A03" fontSize={22} fontWeight={900} fontFamily="Georgia, serif">N</text>
          </g>
          {/* Animated crimson Silk Road trade route */}
          <path
            d="M 155 595 C 255 520 295 410 415 415 C 535 420 565 280 655 265"
            fill="none"
            stroke="#991B1B"
            strokeWidth={7}
            strokeLinecap="round"
            strokeDasharray="18 14"
            strokeDashoffset={dashOff}
          />
          {/* Wax-seal route waypoints */}
          {[
            { x: 155, y: 595, lbl: items[0] ?? "Xi'an" },
            { x: 415, y: 415, lbl: items[1] ?? "Samarkand" },
            { x: 655, y: 265, lbl: items[2] ?? "Venice" },
          ].map((pt, i) => (
            <g key={i} transform={`translate(${pt.x}, ${pt.y})`}>
              <circle cx={0} cy={0} r={22} fill="#991B1B" stroke="#FDE68A" strokeWidth={4} />
              <circle cx={0} cy={0} r={8} fill="#FEF3C7" />
              <rect x={-96} y={32} width={192} height={46} rx={8} fill="#FFFBEB" stroke="#6B4423" strokeWidth={3} />
              <text x={0} y={62} textAnchor="middle" fill="#451A03" fontSize={26} fontWeight={800} fontFamily="Georgia, serif">
                {pt.lbl}
              </text>
            </g>
          ))}
        </svg>
        <div style={{ position: "absolute", left: 32, right: 32, bottom: 26, backgroundColor: "#451A03", border: "2.5px solid #FDE68A", borderRadius: 14, padding: "14px 24px", textAlign: "center" }}>
          <span data-text-slot="map-caption" style={{ fontFamily: fontOf(tokens.fonts.emphasis), fontStyle: "italic", fontWeight: 700, fontSize: minText, color: "#FEF3C7" }}>
            {props.subtitle ?? "6,400 km Overland Trade Corridor"}
          </span>
        </div>
      </div>
    );
  }

  // 2. #30 EVIDENCE BOARD (Corkboard + Polaroid clippings + Red Pushpins + Taut Red Yarn!)
  if (props.theme === "evidence-board") {
    const cards = [
      { x: 48, y: 74, rot: -4, title: items[0] ?? "EXHIBIT A · LEAD", note: "Timestamped source clip verified" },
      { x: 415, y: 122, rot: 3, title: items[1] ?? "EXHIBIT B · PROOF", note: "Cross-checked with telemetry log" },
      { x: 205, y: 470, rot: -2, title: items[2] ?? "VERDICT · MATCH", note: "All three signals converge" },
    ];
    return (
      <div
        style={{
          position: "absolute",
          left: box.x,
          top: box.y,
          width: box.w,
          height: box.h,
          borderRadius: 24,
          overflow: "hidden",
          background: "radial-gradient(circle at 50% 45%, #C49461 0%, #9E6E3E 75%, #7C5129 100%)",
          border: "12px solid #451A03",
          boxSizing: "border-box",
          boxShadow: "inset 0 0 48px rgba(0,0,0,0.4)",
          opacity: on ? Math.min(1, p * 1.5) : 0,
        }}
      >
        {/* Subtle corkboard grain */}
        <div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(rgba(69,26,3,0.22) 1.5px, transparent 1.5px)", backgroundSize: "18px 18px" }} />
        {/* Red Detective Yarn Lines connecting pushpins */}
        <svg width="100%" height="100%" viewBox="0 0 800 840" preserveAspectRatio="none" style={{ position: "absolute", inset: 0 }}>
          <line x1={210} y1={92} x2={570} y2={140} stroke="#DC2626" strokeWidth={5} />
          <line x1={570} y1={140} x2={375} y2={485} stroke="#DC2626" strokeWidth={5} />
          <line x1={210} y1={92} x2={375} y2={485} stroke="#DC2626" strokeWidth={5} strokeDasharray="12 8" />
        </svg>
        {/* Pinned Evidence Cards */}
        {cards.map((c, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${(c.x / 800) * 100}%`,
              top: `${(c.y / 840) * 100}%`,
              width: "44%",
              backgroundColor: i === 2 ? "#FEF9C3" : "#FFFBEB",
              border: "3px solid #1C1917",
              borderRadius: 10,
              padding: "28px 20px 20px 20px",
              boxShadow: "6px 10px 18px rgba(0,0,0,0.38)",
              transform: `rotate(${c.rot}deg)`,
            }}
          >
            {/* Red Pushpin */}
            <div style={{ position: "absolute", left: "50%", top: -14, width: 28, height: 28, borderRadius: 999, backgroundColor: "#DC2626", border: "3px solid #7F1D1D", transform: "translateX(-50%)", boxShadow: "0 4px 8px rgba(0,0,0,0.45)" }} />
            <div data-text-slot={`ev-title-${i}`} style={{ fontFamily: fontOf(tokens.fonts.mono), fontWeight: 900, fontSize: minText, color: "#991B1B" }}>
              {c.title}
            </div>
            <div data-text-slot={`ev-note-${i}`} style={{ fontFamily: fontOf(tokens.fonts.body), fontWeight: 700, fontSize: 28, color: "#1C1917", marginTop: 8, lineHeight: 1.25 }}>
              {c.note}
            </div>
          </div>
        ))}
      </div>
    );
  }

  // 3. #31 STORYBOOK (Open Illustrated Hardcover Spread + Painted Castle Sunrise + Drop Cap)
  if (props.theme === "storybook") {
    return (
      <div
        style={{
          position: "absolute",
          left: box.x,
          top: box.y,
          width: box.w,
          height: box.h,
          borderRadius: 28,
          overflow: "hidden",
          background: "linear-gradient(180deg, #FDF6E7 0%, #F5E6CC 100%)",
          border: "4px solid #78350F",
          boxShadow: "0 20px 44px rgba(120,53,15,0.2)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 28,
          boxSizing: "border-box",
          opacity: on ? Math.min(1, p * 1.5) : 0,
        }}
      >
        {/* Hardcover Open Book Frame */}
        <div style={{ display: "flex", height: "86%", borderRadius: 18, overflow: "hidden", border: "6px solid #78350F", boxShadow: "0 16px 36px rgba(0,0,0,0.24)", backgroundColor: "#FFFDF7" }}>
          {/* Left Page: Whimsical Painted Storybook Illustration */}
          <div style={{ flex: 1, borderRight: "4px solid #E7D5B8", position: "relative", overflow: "hidden" }}>
            <svg width="100%" height="100%" viewBox="0 0 400 680" preserveAspectRatio="xMidYMid slice">
              <defs>
                <linearGradient id="sb-sky" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FDE68A" />
                  <stop offset="55%" stopColor="#FDBA74" />
                  <stop offset="100%" stopColor="#FB7185" />
                </linearGradient>
              </defs>
              <rect width="400" height="680" fill="url(#sb-sky)" />
              {/* Golden sunrise orb */}
              <circle cx={200} cy={220} r={84} fill="#FEF08A" opacity={0.9} />
              {/* Distant painted hills */}
              <path d="M 0 460 Q 120 340 240 430 T 400 410 L 400 680 L 0 680 Z" fill="#0F766E" />
              <path d="M 0 540 Q 150 450 300 530 T 400 510 L 400 680 L 0 680 Z" fill="#115E59" />
              {/* Storybook Hilltop Castle */}
              <rect x={148} y={288} width={104} height={110} fill="#FFFBEB" stroke="#78350F" strokeWidth={4} />
              <rect x={122} y={248} width={44} height={150} fill="#FEF3C7" stroke="#78350F" strokeWidth={4} />
              <rect x={234} y={248} width={44} height={150} fill="#FEF3C7" stroke="#78350F" strokeWidth={4} />
              <polygon points="116,248 144,186 172,248" fill="#B91C1C" />
              <polygon points="228,248 256,186 284,248" fill="#B91C1C" />
              <polygon points="168,288 200,218 232,288" fill="#DC2626" />
              {/* Arched golden gate */}
              <path d="M 182 398 L 182 350 A 18 18 0 0 1 218 350 L 218 398 Z" fill="#78350F" />
              {/* Winding golden storybook path */}
              <path d="M 200 398 Q 160 490 220 560 T 170 680" fill="none" stroke="#FDE68A" strokeWidth={24} strokeLinecap="round" />
            </svg>
          </div>
          {/* Right Page: Classic Serif Storybook Typography + Ribbon Bookmark */}
          <div style={{ flex: 1, padding: "40px 30px", display: "flex", flexDirection: "column", justifyContent: "space-between", position: "relative" }}>
            <div style={{ position: "absolute", right: 24, top: 0, width: 28, height: 96, backgroundColor: "#B91C1C", clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 78%, 0 100%)" }} />
            <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
              <div data-text-slot="sb-chapter" style={{ fontFamily: fontOf(tokens.fonts.mono), fontWeight: 800, fontSize: 28, color: "#B91C1C", letterSpacing: 2 }}>
                CHAPTER ONE
              </div>
              <div data-text-slot="sb-text" style={{ fontFamily: fontOf(tokens.fonts.emphasis), fontWeight: 700, fontSize: 40, color: "#1C1917", lineHeight: 1.28 }}>
                {props.subtitle ?? "Every unforgettable brand tells its story one crisp chapter at a time."}
              </div>
            </div>
            <div data-text-slot="sb-page" style={{ fontFamily: fontOf(tokens.fonts.emphasis), fontStyle: "italic", fontSize: 30, color: "#78350F", textAlign: "right" }}>
              Page 01
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 4. #32 PIXEL QUEST (Authentic 8-Bit Retro RPG Screen: Pixel Castle, Hero, Hearts, Coins & Quest Box!)
  if (props.theme === "pixel-quest") {
    const bounceY = Math.round(Math.sin(frame / 6) * 8);
    return (
      <div
        style={{
          position: "absolute",
          left: box.x,
          top: box.y,
          width: box.w,
          height: box.h,
          borderRadius: 20,
          overflow: "hidden",
          backgroundColor: "#0B1026",
          border: "6px solid #38BDF8",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 28,
          opacity: on ? Math.min(1, p * 1.5) : 0,
        }}
      >
        {/* Top 8-Bit HUD Bar (HP Hearts + XP) */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", backgroundColor: "#172554", border: "4px solid #60A5FA", padding: "14px 22px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span data-text-slot="pq-hp" style={{ fontFamily: fontOf(tokens.fonts.mono), fontWeight: 900, fontSize: minText, color: "#FDE047" }}>HP</span>
            {[0, 1, 2].map((h) => (
              <svg key={h} width={34} height={30} viewBox="0 0 10 9" shapeRendering="crispEdges">
                <rect x={1} y={0} width={3} height={2} fill="#EF4444" />
                <rect x={6} y={0} width={3} height={2} fill="#EF4444" />
                <rect x={0} y={2} width={10} height={3} fill="#EF4444" />
                <rect x={1} y={5} width={8} height={2} fill="#EF4444" />
                <rect x={3} y={7} width={4} height={2} fill="#EF4444" />
              </svg>
            ))}
          </div>
          <span data-text-slot="pq-xp" style={{ fontFamily: fontOf(tokens.fonts.mono), fontWeight: 900, fontSize: minText, color: "#4ADE80" }}>
            {props.metric ?? "XP +500"}
          </span>
        </div>

        {/* Center 8-Bit Pixel Art World (Pixel Sky, Moon, Castle, Hero Knight, Grass Blocks!) */}
        <svg width="100%" height="58%" viewBox="0 0 800 480" shapeRendering="crispEdges">
          {/* Pixel Stars */}
          {[[80, 50], [190, 90], [340, 40], [520, 75], [680, 48], [730, 120]].map(([sx, sy], i) => (
            <rect key={i} x={sx} y={sy} width={12} height={12} fill="#FEF08A" />
          ))}
          {/* Pixel Castle on Right */}
          <rect x={490} y={140} width={220} height={220} fill="#475569" />
          <rect x={470} y={110} width={40} height={50} fill="#64748B" />
          <rect x={580} y={110} width={40} height={50} fill="#64748B" />
          <rect x={690} y={110} width={40} height={50} fill="#64748B" />
          <rect x={570} y={250} width={60} height={110} fill="#1E293B" />
          <rect x={520} y={180} width={28} height={36} fill="#FACC15" />
          <rect x={652} y={180} width={28} height={36} fill="#FACC15" />
          {/* Floating Golden Coin */}
          <rect x={350} y={180 + bounceY} width={44} height={56} fill="#FACC15" />
          <rect x={364} y={194 + bounceY} width={16} height={28} fill="#FEF08A" />
          {/* 8-Bit Pixel Hero Sprite */}
          <g transform={`translate(150, ${220 - bounceY})`}>
            <rect x={24} y={0} width={64} height={24} fill="#38BDF8" />
            <rect x={24} y={24} width={64} height={44} fill="#FDE68A" />
            <rect x={64} y={36} width={12} height={12} fill="#0F172A" />
            <rect x={16} y={68} width={80} height={52} fill="#2563EB" />
            <rect x={96} y={76} width={48} height={14} fill="#E2E8F0" />
            <rect x={24} y={120} width={24} height={24} fill="#1E293B" />
            <rect x={64} y={120} width={24} height={24} fill="#1E293B" />
          </g>
          {/* Blocky 8-Bit Grass & Dirt Ground */}
          <rect x={0} y={360} width={800} height={32} fill="#22C55E" />
          <rect x={0} y={392} width={800} height={88} fill="#78350F" />
          {[0, 100, 200, 300, 400, 500, 600, 700].map((gx) => (
            <rect key={gx} x={gx + 16} y={412} width={44} height={28} fill="#92400E" />
          ))}
        </svg>

        {/* Classic Beveled 8-Bit RPG Dialogue Box */}
        <div style={{ backgroundColor: "#0F172A", border: "5px solid #F8FAFC", padding: "20px 26px", display: "flex", flexDirection: "column", gap: 10 }}>
          {items.slice(0, 2).map((line, i) => (
            <div key={i} data-text-slot={`pq-line-${i}`} style={{ fontFamily: fontOf(tokens.fonts.mono), fontWeight: 800, fontSize: minText, color: i === 0 ? "#4ADE80" : "#F8FAFC" }}>
              {`> ${line}`}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 5. #36 TACTICS BOARD (Sports Pitch Chalkboard with X/O Formations + Dashed Chalk Play Arrows!)
  if (props.theme === "tactics-board") {
    return (
      <div
        style={{
          position: "absolute",
          left: box.x,
          top: box.y,
          width: box.w,
          height: box.h,
          borderRadius: 24,
          overflow: "hidden",
          background: "linear-gradient(180deg, #14532D 0%, #166534 50%, #14532D 100%)",
          border: "8px solid #E2E8F0",
          boxSizing: "border-box",
          boxShadow: "0 20px 44px rgba(0,0,0,0.38)",
          opacity: on ? Math.min(1, p * 1.5) : 0,
        }}
      >
        <svg width="100%" height="100%" viewBox="0 0 800 840" preserveAspectRatio="xMidYMid slice">
          {/* Chalk Pitch Markings */}
          <rect x={44} y={44} width={712} height={752} fill="none" stroke="#F8FAFC" strokeWidth={5} opacity={0.85} />
          <line x1={44} y1={420} x2={756} y2={420} stroke="#F8FAFC" strokeWidth={4} opacity={0.8} />
          <circle cx={400} cy={420} r={96} fill="none" stroke="#F8FAFC" strokeWidth={4} opacity={0.8} />
          <rect x={220} y={44} width={360} height={135} fill="none" stroke="#F8FAFC" strokeWidth={4} opacity={0.8} />
          <rect x={220} y={661} width={360} height={135} fill="none" stroke="#F8FAFC" strokeWidth={4} opacity={0.8} />

          {/* Dashed Yellow Playmaker Chalk Arrows */}
          <path d="M 210 610 Q 170 430 370 360" fill="none" stroke="#FDE047" strokeWidth={8} strokeDasharray="18 14" strokeLinecap="round" />
          <polygon points="384,352 350,342 362,374" fill="#FDE047" />
          <path d="M 415 340 Q 560 270 535 165" fill="none" stroke="#FDE047" strokeWidth={8} strokeDasharray="18 14" strokeLinecap="round" />
          <polygon points="530,146 516,178 548,172" fill="#FDE047" />

          {/* Chalk X Players (Offense) */}
          {[
            [210, 620],
            [400, 355],
            [595, 595],
          ].map(([cx, cy], i) => (
            <g key={`x${i}`} transform={`translate(${cx}, ${cy})`}>
              <line x1={-24} y1={-24} x2={24} y2={24} stroke="#FDE047" strokeWidth={10} strokeLinecap="round" />
              <line x1={24} y1={-24} x2={-24} y2={24} stroke="#FDE047" strokeWidth={10} strokeLinecap="round" />
            </g>
          ))}
          {/* Chalk O Defenders */}
          {[
            [290, 235],
            [520, 260],
            [400, 145],
          ].map(([cx, cy], i) => (
            <circle key={`o${i}`} cx={cx} cy={cy} r={26} fill="none" stroke="#F8FAFC" strokeWidth={9} />
          ))}
        </svg>

        {/* Grounded Playbook Labels */}
        <div style={{ position: "absolute", left: 28, right: 28, bottom: 26, display: "flex", gap: 14, justifyContent: "space-between" }}>
          {items.slice(0, 3).map((step, i) => (
            <div key={i} style={{ flex: 1, backgroundColor: "#0F172A", border: "2.5px solid #FDE047", borderRadius: 14, padding: "12px 14px", textAlign: "center" }}>
              <span data-text-slot={`tactic-${i}`} style={{ fontFamily: fontOf(tokens.fonts.mono), fontWeight: 900, fontSize: 30, color: "#FEF08A" }}>
                {step}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 6. #53 STACK SPLIT (True Top Footage Half / Crisp Center Split Divider / Bottom Animated Motion Loop Half!)
  const barPulse = (idx: number) => 0.55 + 0.45 * Math.abs(Math.sin(frame / 10 + idx * 0.9));
  return (
    <div
      style={{
        position: "absolute",
        left: box.x,
        top: box.y,
        width: box.w,
        height: box.h,
        borderRadius: 24,
        overflow: "hidden",
        border: "4px solid #0F172A",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        opacity: on ? Math.min(1, p * 1.5) : 0,
      }}
    >
      {/* TOP HALF: Creator Footage / Talking-Head Slot */}
      <div style={{ flex: 1, background: "linear-gradient(160deg, #1E293B 0%, #0F172A 100%)", padding: 28, display: "flex", flexDirection: "column", justifyContent: "space-between", position: "relative" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ backgroundColor: "#DC2626", borderRadius: 999, padding: "8px 20px" }}>
            <span data-text-slot="split-top-tag" style={{ fontFamily: fontOf(tokens.fonts.mono), fontWeight: 900, fontSize: 28, color: "#FFFFFF" }}>
              TOP · ENGINE FOOTAGE
            </span>
          </div>
          <span data-text-slot="split-tc" style={{ fontFamily: fontOf(tokens.fonts.mono), fontWeight: 800, fontSize: 28, color: "#94A3B8" }}>
            00:04:12
          </span>
        </div>
        <div style={{ textAlign: "center", padding: "12px 0" }}>
          <div style={{ width: 108, height: 108, borderRadius: 999, backgroundColor: "#334155", border: "4px solid #38BDF8", margin: "0 auto 14px auto", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width={52} height={52} viewBox="0 0 24 24" fill="none" stroke="#7DD3FC" strokeWidth={2.4}>
              <circle cx={12} cy={8} r={4} />
              <path d="M 5 20 C 5 16 19 16 19 20" />
            </svg>
          </div>
          <span data-text-slot="split-top-label" style={{ fontFamily: fontOf(tokens.fonts.body), fontWeight: 700, fontSize: minText, color: "#E2E8F0" }}>
            {items[0] ?? "Speaker clip composited by Engine"}
          </span>
        </div>
      </div>

      {/* CRISP HIGH-CONTRAST HORIZONTAL SPLIT DIVIDER */}
      <div style={{ height: 14, backgroundColor: "#FACC15", borderTop: "3px solid #0F172A", borderBottom: "3px solid #0F172A" }} />

      {/* BOTTOM HALF: Motion Studio Seamless Kinetic Loop */}
      <div style={{ flex: 1, background: "linear-gradient(180deg, #FEF9C3 0%, #FDE047 100%)", padding: 28, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ backgroundColor: "#0F172A", borderRadius: 999, padding: "8px 20px" }}>
            <span data-text-slot="split-bot-tag" style={{ fontFamily: fontOf(tokens.fonts.mono), fontWeight: 900, fontSize: 28, color: "#FDE047" }}>
              BOTTOM · MOTION LOOP
            </span>
          </div>
          <span data-text-slot="split-fps" style={{ fontFamily: fontOf(tokens.fonts.mono), fontWeight: 900, fontSize: 28, color: "#0F172A" }}>
            30 FPS LOOP
          </span>
        </div>
        {/* Animated rainbow kinetic bars */}
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 20, height: 180 }}>
          {["#EF4444", "#F97316", "#22C55E", "#3B82F6", "#8B5CF6", "#EC4899"].map((col, bi) => (
            <div
              key={bi}
              style={{
                width: 66,
                height: Math.round(52 + 120 * barPulse(bi)),
                backgroundColor: col,
                border: "4px solid #0F172A",
                borderRadius: 12,
                boxShadow: "4px 4px 0 #0F172A",
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export const SECTION_A_PARTS: Record<string, React.FC<PartProps<never>>> = {
  "section-a-stage": SectionAStage as React.FC<PartProps<never>>,
};
