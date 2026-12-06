// B5 (S8) Original Code-Drawn Character Story Parts (zero copyrighted characters, crisp vector SVG + live lip-sync):
// 1. #58 Shadow Puppets: warm backlit theatre screen, pleated crimson curtains, organic tree, jointed silhouettes on moving rods.
// 2. #59 Visual Novel: sunlit studio room backdrop, original anime-inspired bust with flowing curved hair + blinking + lip-sync.
// 3. #60 Rubber Hose Reel: 1930s monochrome sepia-grey cartoon with noodle limbs, pie-cut eyes, 3-stripe gloves, ringing alarm clock.
// 4. Notion Part 5 Flat Cartoon: vibrant modern flat-vector explainer character with full black-outlined limbs, eyebrows, ears & gestures.
import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { visemeAtFrame, visemesFromWords, type VisemeShape } from "../../presenters/visemes";
import type { WordTime } from "../../../contracts/engine_v1/schema";
import type { PartProps } from "./core";

const fontOf = (f: string) => `${f}, "Noto Sans Devanagari", "Noto Sans", sans-serif`;

/** Reusable 9-shape Rhubarb mouth vector renderer. */
export const MouthSvg: React.FC<{ shape: VisemeShape; cx: number; cy: number; scale?: number; color?: string }> = ({
  shape,
  cx,
  cy,
  scale = 1,
  color = "#7F1D1D",
}) => {
  const s = scale;
  switch (shape) {
    case "A": // closed M/B/P
      return <line x1={cx - 14 * s} y1={cy} x2={cx + 14 * s} y2={cy} stroke={color} strokeWidth={4 * s} strokeLinecap="round" />;
    case "B": // clenched K/S/T
      return <rect x={cx - 14 * s} y={cy - 4 * s} width={28 * s} height={8 * s} rx={4 * s} fill="#FFFFFF" stroke={color} strokeWidth={3 * s} />;
    case "C": // open E/AE
      return <ellipse cx={cx} cy={cy + 2 * s} rx={15 * s} ry={9 * s} fill={color} />;
    case "D": // wide AA
      return <ellipse cx={cx} cy={cy + 4 * s} rx={16 * s} ry={14 * s} fill={color} />;
    case "E": // rounded O
      return <circle cx={cx} cy={cy + 2 * s} r={11 * s} fill={color} />;
    case "F": // lip-teeth F/V
      return <path d={`M ${cx - 13 * s} ${cy} Q ${cx} ${cy + 8 * s} ${cx + 13 * s} ${cy}`} fill="none" stroke={color} strokeWidth={4 * s} strokeLinecap="round" />;
    case "G": // tongue L
      return (
        <g>
          <ellipse cx={cx} cy={cy + 2 * s} rx={14 * s} ry={10 * s} fill={color} />
          <ellipse cx={cx} cy={cy + 8 * s} rx={9 * s} ry={4 * s} fill="#F87171" />
        </g>
      );
    case "H": // puckered OO/W
      return <circle cx={cx} cy={cy + 2 * s} r={8 * s} fill={color} />;
    default: // X rest smile
      return <path d={`M ${cx - 14 * s} ${cy - 2 * s} Q ${cx} ${cy + 9 * s} ${cx + 14 * s} ${cy - 2 * s}`} fill="none" stroke={color} strokeWidth={4 * s} strokeLinecap="round" />;
  }
};

/** 1. #58 Shadow Puppets: warm backlit paper screen, pleated crimson velvet curtains, organic tree, dramatic articulated puppets on rods. */
export const ShadowPuppets: React.FC<PartProps<{ caption: string; at?: number }>> = ({ props, tokens, motion, box }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const start = Math.round((props.at ?? 0.1) * fps);
  const p = spring({ frame: frame - start, fps, config: motion.spring });
  const on = frame >= start;
  const minText = Math.max(32, tokens.type.minText);

  // Clear unmistakable narrative choreography from early frame (~44) to late frame (~125):
  // Crow flaps & swoops/leans down to sing, dropping the golden cheese; Fox leaps eagerly forward!
  const act = interpolate(frame, [28, Math.max(90, durationInFrames - 25)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const crowX = 360 + act * 55;
  const crowY = 230 + Math.sin(act * Math.PI) * -45 + act * 28;
  const crowTilt = -12 + act * 34;
  const wingFlap = -28 + Math.sin(frame * 0.22) * 32;
  const beakOpen = 6 + act * 18;

  const foxX = 435 - act * 48;
  const foxY = 555 - act * 58;
  const foxPitch = -4 - act * 24;
  const foxHeadPitch = -16 - act * 22;
  const foxTailWag = -18 + act * 44;
  const cheeseY = act < 0.35 ? crowY + 12 : interpolate(act, [0.35, 1], [crowY + 12, 430]);
  const cheeseX = act < 0.35 ? crowX + 64 : interpolate(act, [0.35, 1], [crowX + 64, 470]);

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
        background: "radial-gradient(circle at 50% 42%, #FEF08A 0%, #F59E0B 48%, #9A3412 88%, #451A03 100%)",
        border: "3px solid #451A03",
        boxShadow: "0 20px 44px rgba(0,0,0,0.42)",
        opacity: on ? Math.min(1, p * 1.5) : 0,
      }}
    >
      <svg width="100%" height="100%" viewBox="0 0 800 840" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="sp-lantern" cx="50%" cy="42%" r="55%">
            <stop offset="0%" stopColor="#FFFBEB" stopOpacity="0.55" />
            <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#451A03" stopOpacity="0.45" />
          </radialGradient>
        </defs>
        <rect x={0} y={0} width={800} height={840} fill="url(#sp-lantern)" />

        {/* Subtle warm paper fibre silhouette rays */}
        <circle cx={400} cy={340} r={240} fill="#FEF9C3" opacity={0.14} />
        <circle cx={400} cy={340} r={160} fill="#FFFBEB" opacity={0.14} />

        {/* Organic gnarled silhouette tree with curved branches and layered foliage */}
        <path
          d="M 108 675 C 122 570 132 455 128 340 C 124 265 112 210 116 140 L 166 135 C 166 198 175 232 232 240 C 296 248 358 232 426 244 C 436 246 436 260 422 262 C 350 268 286 272 216 284 C 186 290 176 314 176 358 C 176 465 190 578 214 675 Z"
          fill="#16100C"
        />
        {/* Secondary upper twig */}
        <path d="M 248 242 C 276 200 315 178 360 165 C 366 164 368 173 360 176 C 318 192 288 214 268 248 Z" fill="#16100C" />
        {/* Organic scalloped leaf canopy (multi-lobe Bezier silhouette, zero simple circles) */}
        <path
          d="M 65 215 C 62 155 102 105 158 98 C 184 62 248 52 292 84 C 338 72 392 98 398 144 C 428 152 442 192 414 214 C 378 228 332 212 298 202 C 266 225 218 216 192 198 C 154 226 98 236 65 215 Z"
          fill="#16100C"
        />
        {/* Hanging silhouette vine leaves */}
        <path d="M 285 262 Q 290 295 278 320" fill="none" stroke="#16100C" strokeWidth={4} />
        <ellipse cx={276} cy={326} rx={11} ry={6} fill="#16100C" transform="rotate(-24 276 326)" />
        <ellipse cx={292} cy={302} rx={9} ry={5} fill="#16100C" transform="rotate(28 292 302)" />

        {/* Glowing golden cheese wedge dropping from crow toward fox */}
        <polygon
          points={`${cheeseX},${cheeseY} ${cheeseX + 26},${cheeseY + 10} ${cheeseX + 8},${cheeseY + 28}`}
          fill="#FDE047"
          stroke="#16100C"
          strokeWidth={3}
        />

        {/* Visible moving vertical & angled puppet rods for Crow */}
        <line x1={crowX - 4} y1={crowY + 12} x2={crowX - 18} y2={700} stroke="#291E18" strokeWidth={4.5} opacity={0.82} />
        <line x1={crowX - 28} y1={crowY - 12} x2={crowX - 68} y2={700} stroke="#291E18" strokeWidth={3.5} opacity={0.72} />

        {/* Articulated Crow Puppet with flapping wing & hinged beak */}
        <g transform={`translate(${crowX}, ${crowY}) rotate(${crowTilt})`}>
          {/* Tail feathers */}
          <path d="M -32 4 L -86 -16 L -74 2 L -84 18 L -30 14 Z" fill="#0E0A08" />
          {/* Sculpted bird torso */}
          <path d="M -40 4 C -36 -24 14 -30 38 -8 C 46 6 32 26 -4 26 C -26 26 -42 18 -40 4 Z" fill="#0E0A08" />
          {/* Articulated flapping wing */}
          <g transform={`translate(-8, -8) rotate(${wingFlap})`}>
            <path d="M 0 0 C -18 -46 -64 -62 -86 -36 C -66 -18 -54 -4 -22 10 Z" fill="#0E0A08" />
            <circle cx={0} cy={0} r={4} fill="#F59E0B" opacity={0.75} />
          </g>
          {/* Crow head + hinged upper/lower beak + cutout eye */}
          <g transform="translate(34, -18)">
            <circle cx={0} cy={0} r={19} fill="#0E0A08" />
            <circle cx={5} cy={-4} r={4} fill="#FEF08A" />
            <polygon points="15,-8 52,-12 16,1" fill="#0E0A08" transform={`rotate(${-beakOpen * 0.4} 15 -4)`} />
            <polygon points="14,1 48,8 14,9" fill="#0E0A08" transform={`rotate(${beakOpen * 0.5} 14 4)`} />
          </g>
          {/* Perched talons */}
          <path d="M 4 24 L 0 44 M 14 24 L 16 44" stroke="#0E0A08" strokeWidth={5} strokeLinecap="round" />
        </g>

        {/* Rolling stage hill silhouette with tufts of grass */}
        <path d="M 62 678 Q 245 612 430 658 T 738 642 L 738 840 L 62 840 Z" fill="#16100C" />
        <path d="M 590 644 L 582 612 L 596 638 L 606 608 L 610 642 Z" fill="#16100C" />

        {/* Visible moving puppet control rods for Fox */}
        <line x1={foxX - 10} y1={foxY + 12} x2={foxX + 8} y2={710} stroke="#291E18" strokeWidth={4.5} opacity={0.85} />
        <line x1={foxX + 66} y1={foxY - 18} x2={foxX + 94} y2={710} stroke="#291E18" strokeWidth={4} opacity={0.8} />

        {/* Jointed Anatomical Fox Puppet (curved haunches, tapered legs, brass pivot pins) */}
        <g transform={`translate(${foxX}, ${foxY}) rotate(${foxPitch})`}>
          {/* Sweeping articulated bushy tail */}
          <g transform={`translate(-66, 2) rotate(${foxTailWag})`}>
            <path d="M 0 0 C -36 -34 -92 -30 -122 10 C -92 38 -36 32 0 14 Z" fill="#0E0A08" />
            <circle cx={0} cy={6} r={4} fill="#F59E0B" opacity={0.75} />
          </g>
          {/* Back haunch + tapered hind legs */}
          <path d="M -54 14 C -68 38 -52 68 -64 102 L -48 104 C -36 74 -34 46 -26 24 Z" fill="#0E0A08" />
          <path d="M -26 20 C -30 48 -18 76 -26 106 L -10 106 C -4 76 -4 48 0 24 Z" fill="#0E0A08" />
          {/* Tapered forelegs reaching up */}
          <g transform={`translate(44, 18) rotate(${-10 - act * 38})`}>
            <path d="M -8 0 C -4 34 8 62 22 86 L 34 80 C 22 54 14 28 10 0 Z" fill="#0E0A08" />
          </g>
          <g transform={`translate(24, 22) rotate(${4 - act * 22})`}>
            <path d="M -8 0 C -8 34 -4 62 4 86 L 16 82 C 12 56 10 28 8 0 Z" fill="#0E0A08" />
          </g>
          {/* Lithe sculpted body & neck */}
          <path d="M -72 8 C -68 -24 22 -28 62 -14 C 76 -4 64 26 28 30 C -18 34 -68 28 -72 8 Z" fill="#0E0A08" />
          {/* Articulated fox head & tall pointed ears */}
          <g transform={`translate(66, -18) rotate(${foxHeadPitch})`}>
            <path d="M -22 12 C -26 -14 -4 -26 18 -24 L 62 -8 L 18 14 C 4 20 -16 20 -22 12 Z" fill="#0E0A08" />
            <polygon points="-14,-18 -4,-58 10,-22" fill="#0E0A08" />
            <polygon points="4,-22 20,-62 26,-16" fill="#0E0A08" />
            <circle cx={14} cy={-8} r={4.5} fill="#FEF08A" />
            <circle cx={0} cy={4} r={4} fill="#F59E0B" opacity={0.75} />
          </g>
        </g>

        {/* Pleated Crimson Velvet Stage Curtains (Left & Right) + Scalloped Top Valance */}
        <g>
          {/* Left curtain folds */}
          <path d="M 0 0 L 94 0 C 86 240 62 390 88 520 C 70 640 84 740 76 840 L 0 840 Z" fill="#7F1D1D" />
          <path d="M 18 0 L 42 0 C 36 260 28 520 34 840 L 14 840 Z" fill="#991B1B" opacity={0.85} />
          <path d="M 52 0 L 76 0 C 66 250 52 440 68 840 L 46 840 Z" fill="#5C1111" opacity={0.75} />
          {/* Left gold tieback rope */}
          <path d="M 0 495 Q 48 522 86 508" fill="none" stroke="#F59E0B" strokeWidth={6} strokeLinecap="round" />

          {/* Right curtain folds */}
          <path d="M 800 0 L 706 0 C 714 240 738 390 712 520 C 730 640 716 740 724 840 L 800 840 Z" fill="#7F1D1D" />
          <path d="M 782 0 L 758 0 C 764 260 772 520 766 840 L 786 840 Z" fill="#991B1B" opacity={0.85} />
          <path d="M 748 0 L 724 0 C 734 250 748 440 732 840 L 754 840 Z" fill="#5C1111" opacity={0.75} />
          {/* Right gold tieback rope */}
          <path d="M 800 495 Q 752 522 714 508" fill="none" stroke="#F59E0B" strokeWidth={6} strokeLinecap="round" />

          {/* Scalloped Velvet Top Valance + Gold Trim */}
          <path
            d="M 0 0 L 800 0 L 800 58 Q 700 88 600 54 Q 500 92 400 54 Q 300 92 200 54 Q 100 88 0 58 Z"
            fill="#601212"
            stroke="#F59E0B"
            strokeWidth={3.5}
          />
        </g>
      </svg>

      {/* Bottom Stage Caption Bar */}
      <div
        style={{
          position: "absolute",
          left: 24,
          right: 24,
          bottom: 24,
          background: "#18120E",
          border: "2px solid #F59E0B",
          borderRadius: 18,
          padding: "16px 24px",
        }}
      >
        <div data-text-slot="puppet-caption" style={{ fontFamily: fontOf(tokens.fonts.body), fontWeight: 700, fontSize: minText, color: "#FEF3C7", textAlign: "center" }}>
          {props.caption}
        </div>
      </div>
    </div>
  );
};

/** 2. #59 Visual Novel: rich sunlit room backdrop, original anime-inspired bust with flowing curved hair fringe + blinking + lip-sync. */
export const VisualNovel: React.FC<
  PartProps<{ speaker: string; line: string; wordTimes?: WordTime[]; at?: number }>
> = ({ props, tokens, motion, box }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const start = Math.round((props.at ?? 0.1) * fps);
  const p = spring({ frame: frame - start, fps, config: motion.spring });
  const on = frame >= start;
  const minText = Math.max(32, tokens.type.minText);
  const cues = props.wordTimes?.length
    ? visemesFromWords(props.wordTimes)
    : visemesFromWords(
        props.line.split(/\s+/).map((w, i) => ({ w, s: 0.2 + i * 0.26, e: 0.2 + (i + 0.85) * 0.26 })),
      );
  const mouth = visemeAtFrame(cues, frame, fps);
  const blink = frame % 90 >= 84 && frame % 90 <= 87;
  const breathe = Math.sin(frame / 16) * 6;
  const headTilt = Math.sin(frame / 28) * 2.5;
  const sparkleScale = 0.88 + Math.sin(frame / 10) * 0.16;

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
        background: "linear-gradient(180deg, #C7E3FF 0%, #EDE9FE 48%, #FCE7F3 100%)",
        border: "2px solid #C4B5FD",
        boxShadow: "0 20px 44px rgba(30,27,75,0.22)",
        opacity: on ? Math.min(1, p * 1.5) : 0,
      }}
    >
      <svg width="100%" height="100%" viewBox="0 0 800 840" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="vn-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#93C5FD" />
            <stop offset="55%" stopColor="#E0F2FE" />
            <stop offset="100%" stopColor="#FEF3C7" />
          </linearGradient>
          <linearGradient id="vn-beam" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFBEB" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#FEF08A" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="vn-hair" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3730A3" />
            <stop offset="55%" stopColor="#312E81" />
            <stop offset="100%" stopColor="#1E1B4B" />
          </linearGradient>
        </defs>

        {/* Sunlit Studio Room Interior */}
        {/* Distant studio wall */}
        <rect x={0} y={0} width={800} height={540} fill="#F5F3FF" opacity={0.45} />
        {/* Large sunlit window with sky view & mullions */}
        <rect x={68} y={36} width={664} height={380} rx={16} fill="url(#vn-sky)" stroke="#DDD6FE" strokeWidth={12} />
        {/* Soft distant clouds through window */}
        <ellipse cx={210} cy={145} rx={78} ry={26} fill="#FFFFFF" opacity={0.78} />
        <ellipse cx={580} cy={120} rx={92} ry={28} fill="#FFFFFF" opacity={0.72} />
        <ellipse cx={640} cy={195} rx={64} ry={22} fill="#FFFFFF" opacity={0.65} />
        {/* Window mullions */}
        <line x1={400} y1={36} x2={400} y2={416} stroke="#DDD6FE" strokeWidth={10} />
        <line x1={68} y1={226} x2={732} y2={226} stroke="#DDD6FE" strokeWidth={10} />
        {/* Wooden windowsill */}
        <rect x={44} y={412} width={712} height={24} rx={8} fill="#C4B5FD" />
        {/* Cozy potted plant on left windowsill */}
        <g transform="translate(132, 370)">
          <polygon points="-24,42 -18,0 18,0 24,42" fill="#EC4899" opacity={0.78} />
          <path d="M 0 4 C -18 -26 -42 -28 -32 -4 C -20 4 -8 6 0 4 Z" fill="#10B981" opacity={0.85} />
          <path d="M 0 4 C 18 -30 44 -26 32 -2 C 20 6 8 6 0 4 Z" fill="#059669" opacity={0.85} />
          <path d="M 0 2 C -8 -36 10 -44 12 -10 Z" fill="#34D399" opacity={0.9} />
        </g>
        {/* Warm bookshelf silhouette on right */}
        <rect x={630} y={436} width={130} height={190} rx={10} fill="#DDD6FE" opacity={0.65} />
        <rect x={648} y={460} width={22} height={58} rx={4} fill="#A78BFA" opacity={0.7} />
        <rect x={674} y={472} width={18} height={46} rx={4} fill="#F472B6" opacity={0.68} />
        <rect x={696} y={456} width={24} height={62} rx={4} fill="#60A5FA" opacity={0.68} />

        {/* Diagonal golden afternoon sunbeams */}
        <polygon points="100,40 340,40 620,560 320,560" fill="url(#vn-beam)" />
        <polygon points="430,40 620,40 800,420 640,420" fill="url(#vn-beam)" />

        {/* Warm bokeh orbs & subtle animated sparkles */}
        <circle cx={145} cy={170} r={26} fill="#FFFFFF" opacity={0.35} />
        <circle cx={655} cy={275} r={34} fill="#FDE68A" opacity={0.28} />
        <circle cx={215} cy={310} r={18} fill="#FBCFE8" opacity={0.42} />
        <g transform={`translate(625, 165) scale(${sparkleScale})`}>
          <path d="M 0 -24 L 6 -6 L 24 0 L 6 6 L 0 24 L -6 6 L -24 0 L -6 -6 Z" fill="#FBBF24" opacity={0.9} />
        </g>
        <g transform={`translate(185, 225) scale(${2 - sparkleScale})`}>
          <path d="M 0 -16 L 4 -4 L 16 0 L 4 4 L 0 16 L -4 4 L -16 0 L -4 -4 Z" fill="#38BDF8" opacity={0.85} />
        </g>

        {/* Original stylized anime-inspired bust anchored flush behind the dialogue box */}
        <g transform={`translate(400, ${446 + breathe}) rotate(${headTilt})`}>
          {/* Soft long hair back volume extending cleanly behind dialogue box */}
          <path
            d="M -154 -115 C -174 10 -166 190 -150 310 L 150 310 C 166 190 174 10 154 -115 C 128 -254 -128 -254 -154 -115 Z"
            fill="url(#vn-hair)"
          />
          {/* Navy blazer anchored flush down behind dialogue box (zero floating torso gap!) */}
          <path d="M -212 365 C -192 150 -92 98 -52 94 L 52 94 C 92 98 192 150 212 365 Z" fill="#1E1B4B" />
          {/* Blazer lapels */}
          <polygon points="-58,94 -12,188 -74,158" fill="#312E81" />
          <polygon points="58,94 12,188 74,158" fill="#312E81" />
          {/* White blouse collar & coral ribbon tie */}
          <polygon points="-46,94 0,170 46,94" fill="#F8FAFC" />
          <path d="M -26 116 L 0 132 L 26 116 L 22 142 L 0 136 L -22 142 Z" fill="#EC4899" />
          <circle cx={0} cy={130} r={9} fill="#DB2777" />

          {/* Neck + soft chin shadow */}
          <rect x={-26} y={48} width={52} height={60} rx={18} fill="#FCD5B5" />
          <path d="M -26 62 Q 0 84 26 62 L 26 52 L -26 52 Z" fill="#EBB48F" opacity={0.65} />

          {/* Ears */}
          <ellipse cx={-106} cy={-46} rx={14} ry={22} fill="#FCD5B5" />
          <ellipse cx={106} cy={-46} rx={14} ry={22} fill="#FCD5B5" />

          {/* Refined anime face contour */}
          <path
            d="M -106 -116 C -108 -18 -94 34 -46 62 C -18 76 18 76 46 62 C 94 34 108 -18 106 -116 C 106 -208 -106 -208 -106 -116 Z"
            fill="#FDE2C8"
          />

          {/* Soft eyebrows & subtle nose */}
          <path d="M -68 -90 Q -44 -99 -22 -90" fill="none" stroke="#312E81" strokeWidth={4.5} strokeLinecap="round" />
          <path d="M 22 -90 Q 44 -99 68 -90" fill="none" stroke="#312E81" strokeWidth={4.5} strokeLinecap="round" />
          <path d="M -2 -26 L 3 -18" stroke="#D99B78" strokeWidth={3} strokeLinecap="round" />

          {/* Glossy eyes (with natural blink) */}
          {blink ? (
            <>
              <path d="M -70 -54 Q -45 -40 -20 -54" fill="none" stroke="#1E1B4B" strokeWidth={6} strokeLinecap="round" />
              <path d="M 20 -54 Q 45 -40 70 -54" fill="none" stroke="#1E1B4B" strokeWidth={6} strokeLinecap="round" />
            </>
          ) : (
            <>
              {/* Upper lash line */}
              <path d="M -70 -66 Q -45 -82 -20 -64" fill="none" stroke="#1E1B4B" strokeWidth={7} strokeLinecap="round" />
              <ellipse cx={-45} cy={-54} rx={20} ry={23} fill="#1E1B4B" />
              <ellipse cx={-45} cy={-46} rx={14} ry={11} fill="#4F46E5" opacity={0.75} />
              <circle cx={-38} cy={-63} r={7.5} fill="#FFFFFF" />
              <circle cx={-51} cy={-44} r={3.5} fill="#DDD6FE" />

              <path d="M 20 -64 Q 45 -82 70 -66" fill="none" stroke="#1E1B4B" strokeWidth={7} strokeLinecap="round" />
              <ellipse cx={45} cy={-54} rx={20} ry={23} fill="#1E1B4B" />
              <ellipse cx={45} cy={-46} rx={14} ry={11} fill="#4F46E5" opacity={0.75} />
              <circle cx={52} cy={-63} r={7.5} fill="#FFFFFF" />
              <circle cx={39} cy={-44} r={3.5} fill="#DDD6FE" />
            </>
          )}

          {/* Soft cheek blush */}
          <ellipse cx={-72} cy={-18} rx={19} ry={9} fill="#FB7185" opacity={0.34} />
          <ellipse cx={72} cy={-18} rx={19} ry={9} fill="#FB7185" opacity={0.34} />

          {/* Joyful Lip-Sync Mouth (warm happy anime smile on rest/closed, bright open D-smile when speaking!) */}
          {mouth === "X" || mouth === "A" || mouth === "F" ? (
            <path d="M -22 14 Q 0 32 22 14" fill="none" stroke="#9F1239" strokeWidth={5.5} strokeLinecap="round" />
          ) : (
            <g>
              <path d="M -22 12 Q 0 10 22 12 Q 18 36 0 36 Q -18 36 -22 12 Z" fill="#9F1239" />
              <path d="M -12 28 Q 0 22 12 28 Q 6 35 0 35 Q -6 35 -12 28 Z" fill="#FB7185" />
            </g>
          )}

          {/* Continuous Flowing Curved Anime Hair Fringe + Side Framing Locks (ZERO detached triangles!) */}
          <path
            d="M -132 -98
               C -136 -196 -74 -244 0 -244
               C 74 -244 136 -196 132 -98
               C 128 -26 118 46 106 96
               C 100 40 104 -26 102 -84
               C 90 -110 74 -128 60 -138
               C 56 -110 46 -88 34 -74
               C 36 -104 30 -128 18 -144
               C 6 -114 -12 -92 -28 -78
               C -26 -108 -34 -130 -46 -144
               C -62 -128 -84 -106 -102 -84
               C -104 -26 -100 40 -106 96
               C -118 46 -128 -26 -132 -98 Z"
            fill="url(#vn-hair)"
          />
          {/* Layered glossy anime hair halo highlight */}
          <path
            d="M -86 -166 Q -44 -194 -8 -176 Q 28 -196 86 -164"
            fill="none"
            stroke="#818CF8"
            strokeWidth={8}
            strokeLinecap="round"
            opacity={0.58}
          />
          <path
            d="M -56 -150 Q -28 -164 -10 -152"
            fill="none"
            stroke="#C7D2FE"
            strokeWidth={4}
            strokeLinecap="round"
            opacity={0.55}
          />
        </g>
      </svg>

      {/* Visual Novel Dialogue Box */}
      <div
        style={{
          position: "absolute",
          left: 24,
          right: 24,
          bottom: 24,
          background: "#1E1B4B",
          border: "3px solid #EC4899",
          borderRadius: 22,
          padding: "30px 28px 24px 28px",
          boxShadow: "0 16px 36px rgba(15,23,42,0.45)",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 24,
            top: -26,
            background: "#BE185D",
            borderRadius: 999,
            padding: "8px 24px",
            border: "2px solid #FFFFFF",
          }}
        >
          <span data-text-slot="vn-speaker" style={{ fontFamily: fontOf(tokens.fonts.display), fontWeight: 800, fontSize: minText, color: "#FFFFFF" }}>
            {props.speaker}
          </span>
        </div>
        <div data-text-slot="vn-line" style={{ fontFamily: fontOf(tokens.fonts.body), fontWeight: 600, fontSize: Math.max(minText + 2, 34), color: "#F8FAFC", lineHeight: 1.3 }}>
          {props.line}
        </div>
      </div>
    </div>
  );
};

/** 3. #60 Rubber Hose Reel: 1930s monochrome sepia-grey cartoon with dramatic squash/jump, 3-stripe gloves, ringing twin-bell alarm clock. */
export const RubberHose: React.FC<PartProps<{ caption: string; at?: number }>> = ({ props, tokens, motion, box }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const start = Math.round((props.at ?? 0.1) * fps);
  const p = spring({ frame: frame - start, fps, config: motion.spring });
  const on = frame >= start;
  const minText = Math.max(32, tokens.type.minText);

  // Dramatic 1930s squash-and-stretch jump cycle (clearly contrasting low crouch vs high leap between frame 28 and 62!)
  const cycle = Math.sin((frame - 10) * 0.095); // -1 at crouch, +1 at peak leap
  const jump = Math.max(0, cycle); // 0 on floor, 1 at peak air
  const crouch = Math.max(0, -cycle); // 1 at deep squash
  const bodyY = 445 - jump * 115 + crouch * 34;
  const squashX = 1 + crouch * 0.16 - jump * 0.1;
  const squashY = 1 - crouch * 0.14 + jump * 0.14;
  const armLift = jump * 138 - crouch * 18;
  const legKick = jump * 36;
  const alarmShake = Math.sin(frame * 1.1) * (4 + jump * 6);
  const ringing = jump > 0.35;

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
        background: "radial-gradient(circle at 50% 42%, #EBEBE4 0%, #BEBDB4 62%, #76756D 100%)",
        border: "4px solid #1C1917",
        boxShadow: "0 20px 44px rgba(0,0,0,0.35)",
        opacity: on ? Math.min(1, p * 1.5) : 0,
      }}
    >
      <svg width="100%" height="100%" viewBox="0 0 800 840" preserveAspectRatio="xMidYMid slice">
        {/* Vintage 1930s bedroom wall, floorboards & crooked framed art */}
        <line x1={0} y1={598} x2={800} y2={598} stroke="#292524" strokeWidth={5} />
        <line x1={0} y1={648} x2={800} y2={648} stroke="#292524" strokeWidth={2.5} opacity={0.35} />
        <line x1={0} y1={704} x2={800} y2={704} stroke="#292524" strokeWidth={2.5} opacity={0.35} />
        {/* Vintage sunlit window */}
        <rect x={546} y={76} width={162} height={190} fill="#F5F5EE" stroke="#1C1917" strokeWidth={6} />
        <line x1={627} y1={76} x2={627} y2={266} stroke="#1C1917" strokeWidth={5} />
        <line x1={546} y1={171} x2={708} y2={171} stroke="#1C1917" strokeWidth={5} />
        {/* Crooked 1930s wall picture frame */}
        <g transform="translate(135, 165) rotate(-7)">
          <rect x={-54} y={-44} width={108} height={88} fill="#E5E5DC" stroke="#1C1917" strokeWidth={5} />
          <circle cx={-12} cy={-8} r={14} fill="#1C1917" opacity={0.25} />
          <path d="M -42 32 L -10 2 L 14 22 L 32 6 L 44 32 Z" fill="#1C1917" opacity={0.35} />
        </g>
        {/* Vintage Bed Headboard (left edge prop) */}
        <g transform="translate(36, 435)">
          <rect x={0} y={24} width={155} height={140} rx={12} fill="#D6D3C9" stroke="#1C1917" strokeWidth={5} />
          <path d="M 10 24 C 10 -22 145 -22 145 24" fill="none" stroke="#1C1917" strokeWidth={7} />
          <ellipse cx={64} cy={52} rx={44} ry={22} fill="#F5F5EE" stroke="#1C1917" strokeWidth={4} />
        </g>

        {/* Vintage Nightstand + Ringing Twin-Bell Alarm Clock (right side prop) */}
        <g transform="translate(625, 488)">
          <rect x={-52} y={14} width={104} height={96} rx={6} fill="#C4C2B8" stroke="#1C1917" strokeWidth={5} />
          <line x1={-52} y1={56} x2={52} y2={56} stroke="#1C1917" strokeWidth={4} />
          <circle cx={0} cy={35} r={6} fill="#1C1917" />
          <circle cx={0} cy={82} r={6} fill="#1C1917" />
          {/* Ringing twin-bell alarm clock bouncing on top */}
          <g transform={`translate(0, ${-28 - jump * 14}) rotate(${alarmShake})`}>
            <circle cx={-28} cy={-30} r={14} fill="#1C1917" />
            <circle cx={28} cy={-30} r={14} fill="#1C1917" />
            <line x1={-16} y1={28} x2={-24} y2={40} stroke="#1C1917" strokeWidth={6} strokeLinecap="round" />
            <line x1={16} y1={28} x2={24} y2={40} stroke="#1C1917" strokeWidth={6} strokeLinecap="round" />
            <circle cx={0} cy={0} r={34} fill="#F5F5EE" stroke="#1C1917" strokeWidth={6} />
            <line x1={0} y1={0} x2={0} y2={-18} stroke="#1C1917" strokeWidth={5} strokeLinecap="round" />
            <line x1={0} y1={0} x2={16} y2={6} stroke="#1C1917" strokeWidth={4} strokeLinecap="round" />
            {/* Comic vibration ring arcs */}
            <path d="M -52 -38 Q -64 -20 -52 -2" fill="none" stroke="#1C1917" strokeWidth={4} strokeLinecap="round" />
            <path d="M 52 -38 Q 64 -20 52 -2" fill="none" stroke="#1C1917" strokeWidth={4} strokeLinecap="round" />
            {ringing ? (
              <>
                <path d="M -66 -46 Q -80 -20 -66 6" fill="none" stroke="#1C1917" strokeWidth={3.5} strokeLinecap="round" />
                <path d="M 66 -46 Q 80 -20 66 6" fill="none" stroke="#1C1917" strokeWidth={3.5} strokeLinecap="round" />
              </>
            ) : null}
          </g>
        </g>

        {/* Dynamic floor contact shadow (shrinks when jumping!) */}
        <ellipse cx={395} cy={618} rx={Math.max(58, 118 * squashX - jump * 36)} ry={Math.max(10, 18 - jump * 6)} fill="#1C1917" opacity={0.35 - jump * 0.12} />

        {/* Original Rubber-Hose Cartoon Character (dramatic jump + 3-stripe gloves + comic arcs) */}
        <g transform={`translate(395, ${bodyY}) scale(${squashX}, ${squashY})`}>
          {/* Comic jump motion arcs when airborne */}
          {ringing ? (
            <>
              <path d="M -185 -155 Q -210 -95 -185 -35" fill="none" stroke="#1C1917" strokeWidth={4.5} strokeLinecap="round" strokeDasharray="16 12" />
              <path d="M 185 -155 Q 210 -95 185 -35" fill="none" stroke="#1C1917" strokeWidth={4.5} strokeLinecap="round" strokeDasharray="16 12" />
            </>
          ) : null}

          {/* Noodle legs */}
          <path d={`M -30 82 Q ${-66 - legKick * 0.6} ${128 - legKick * 0.5} ${-56 - legKick} ${166 - legKick * 0.8}`} fill="none" stroke="#111111" strokeWidth={18} strokeLinecap="round" />
          <path d={`M 30 82 Q ${66 + legKick * 0.6} ${128 - legKick * 0.5} ${56 + legKick} ${166 - legKick * 0.8}`} fill="none" stroke="#111111" strokeWidth={18} strokeLinecap="round" />
          {/* Oversized cartoon shoes */}
          <ellipse cx={-68 - legKick} cy={174 - legKick * 0.8} rx={36} ry={18} fill="#111111" transform={`rotate(${-legKick * 0.6} ${-68 - legKick} ${174 - legKick * 0.8})`} />
          <ellipse cx={68 + legKick} cy={174 - legKick * 0.8} rx={36} ry={18} fill="#111111" transform={`rotate(${legKick * 0.6} ${68 + legKick} ${174 - legKick * 0.8})`} />

          {/* Left Noodle Arm + Authentic 3-Stripe Cartoon Glove with Cuff & Thumb */}
          <path d={`M -62 12 Q -138 ${22 - armLift * 0.55} -162 ${56 - armLift}`} fill="none" stroke="#111111" strokeWidth={18} strokeLinecap="round" />
          <g transform={`translate(-164, ${58 - armLift}) rotate(${-12 - jump * 25})`}>
            <rect x={-10} y={-22} width={20} height={14} rx={5} fill="#FFFFFF" stroke="#111111" strokeWidth={4.5} />
            <ellipse cx={0} cy={4} rx={26} ry={22} fill="#FFFFFF" stroke="#111111" strokeWidth={5} />
            <ellipse cx={20} cy={-4} rx={12} ry={9} fill="#FFFFFF" stroke="#111111" strokeWidth={4.5} />
            <line x1={-10} y1={-4} x2={-10} y2={12} stroke="#111111" strokeWidth={3.5} strokeLinecap="round" />
            <line x1={0} y1={-6} x2={0} y2={14} stroke="#111111" strokeWidth={3.5} strokeLinecap="round" />
            <line x1={10} y1={-4} x2={10} y2={12} stroke="#111111" strokeWidth={3.5} strokeLinecap="round" />
          </g>

          {/* Right Noodle Arm + Authentic 3-Stripe Cartoon Glove with Cuff & Thumb */}
          <path d={`M 62 12 Q 138 ${22 - armLift * 0.55} 162 ${56 - armLift}`} fill="none" stroke="#111111" strokeWidth={18} strokeLinecap="round" />
          <g transform={`translate(164, ${58 - armLift}) rotate(${12 + jump * 25})`}>
            <rect x={-10} y={-22} width={20} height={14} rx={5} fill="#FFFFFF" stroke="#111111" strokeWidth={4.5} />
            <ellipse cx={0} cy={4} rx={26} ry={22} fill="#FFFFFF" stroke="#111111" strokeWidth={5} />
            <ellipse cx={-20} cy={-4} rx={12} ry={9} fill="#FFFFFF" stroke="#111111" strokeWidth={4.5} />
            <line x1={-10} y1={-4} x2={-10} y2={12} stroke="#111111" strokeWidth={3.5} strokeLinecap="round" />
            <line x1={0} y1={-6} x2={0} y2={14} stroke="#111111" strokeWidth={3.5} strokeLinecap="round" />
            <line x1={10} y1={-4} x2={10} y2={12} stroke="#111111" strokeWidth={3.5} strokeLinecap="round" />
          </g>

          {/* Round striped torso */}
          <ellipse cx={0} cy={32} rx={68} ry={66} fill="#111111" />
          <rect x={-56} y={40} width={112} height={14} rx={7} fill="#F5F5EE" />
          <circle cx={-20} cy={72} r={9} fill="#F5F5EE" />
          <circle cx={20} cy={72} r={9} fill="#F5F5EE" />

          {/* Expressive round head + lively antenna curl */}
          <path d={`M 0 -170 Q ${24 + jump * 14} ${-215 - jump * 16} ${52 + jump * 10} ${-186 - jump * 14}`} fill="none" stroke="#111111" strokeWidth={10} strokeLinecap="round" />
          <circle cx={0} cy={-92} r={88} fill="#FFFFFF" stroke="#111111" strokeWidth={8} />
          {/* Classic 1930s Pie-Cut Eyes */}
          <ellipse cx={-28} cy={-106} rx={16} ry={28 + jump * 4} fill="#111111" />
          <polygon points="-28,-106 -10,-122 -10,-96" fill="#FFFFFF" />
          <ellipse cx={28} cy={-106} rx={16} ry={28 + jump * 4} fill="#111111" />
          <polygon points="28,-106 46,-122 46,-96" fill="#FFFFFF" />
          {/* Expressive vintage mouth: joyful wide grin on crouch, excited open mouth on leap! */}
          {ringing ? (
            <g>
              <ellipse cx={0} cy={-46} rx={30} ry={22} fill="#111111" />
              <ellipse cx={0} cy={-32} rx={18} ry={8} fill="#E5E5DC" />
            </g>
          ) : (
            <path d="M -46 -56 Q 0 -22 46 -56" fill="none" stroke="#111111" strokeWidth={8} strokeLinecap="round" />
          )}
        </g>
      </svg>

      {/* Vintage Intertitle Card */}
      <div
        style={{
          position: "absolute",
          left: 24,
          right: 24,
          bottom: 24,
          background: "#1C1917",
          border: "3px solid #F5F5F0",
          borderRadius: 16,
          padding: "16px 24px",
        }}
      >
        <div data-text-slot="hose-caption" style={{ fontFamily: fontOf(tokens.fonts.display), fontWeight: 800, fontSize: minText, color: "#F5F5F0", textAlign: "center", textTransform: "uppercase" }}>
          {props.caption}
        </div>
      </div>
    </div>
  );
};

/** 4. Notion Part 5 Flat Cartoon: bold vibrant flat-vector explainer character with matching black-outlined arms, eyebrows, ears & highlights. */
export const FlatCartoon: React.FC<
  PartProps<{ speech: string; label?: string; wordTimes?: WordTime[]; at?: number }>
> = ({ props, tokens, motion, box }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const start = Math.round((props.at ?? 0.1) * fps);
  const p = spring({ frame: frame - start, fps, config: motion.spring });
  const on = frame >= start;
  const minText = Math.max(32, tokens.type.minText);
  const cues = props.wordTimes?.length
    ? visemesFromWords(props.wordTimes)
    : visemesFromWords(props.speech.split(/\s+/).map((w, i) => ({ w, s: 0.2 + i * 0.25, e: 0.2 + (i + 0.85) * 0.25 })));
  const mouth = visemeAtFrame(cues, frame, fps);
  const wave = Math.sin(frame / 9) * 18;
  const leftGesture = Math.cos(frame / 12) * 10;
  const blink = frame % 85 >= 80 && frame % 85 <= 83;
  const browLift = mouth === "D" || mouth === "C" ? -5 : 0;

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
        background: "linear-gradient(180deg, #FEF9C3 0%, #FDE68A 100%)",
        border: "4px solid #1E293B",
        boxShadow: "8px 8px 0 #1E293B",
        opacity: on ? Math.min(1, p * 1.5) : 0,
      }}
    >
      {/* Speech Bubble Top */}
      <div
        style={{
          position: "absolute",
          left: 28,
          right: 28,
          top: 28,
          background: "#FFFFFF",
          border: "4px solid #1E293B",
          borderRadius: 24,
          padding: "20px 26px",
          boxShadow: "6px 6px 0 #1E293B",
        }}
      >
        <div data-text-slot="cartoon-speech" style={{ fontFamily: fontOf(tokens.fonts.display), fontWeight: 800, fontSize: Math.max(minText + 4, 38), color: "#0F172A", lineHeight: 1.2 }}>
          {props.speech.replace(/\s+(\S+)$/, "\u00A0$1")}
        </div>
      </div>

      {/* Original Flat-Vector Explainer Character (Consistent thick #1E293B ink outlines everywhere!) */}
      <svg width="100%" height="100%" viewBox="0 0 800 840" preserveAspectRatio="xMidYMid slice">
        {/* Background floor band + subtle studio dots */}
        <rect x={0} y={640} width={800} height={200} fill="#F59E0B" opacity={0.35} />
        <line x1={0} y1={640} x2={800} y2={640} stroke="#1E293B" strokeWidth={4} opacity={0.22} />

        <g transform="translate(390, 565)">
          {/* Right waving arm (outer thick #1E293B ink stroke + inner #2563EB fill, seamlessly behind shoulder!) */}
          <path d={`M 68 42 Q 168 -26 ${198 + wave * 0.6} ${-152 - wave}`} fill="none" stroke="#1E293B" strokeWidth={54} strokeLinecap="round" />
          <path d={`M 68 42 Q 168 -26 ${198 + wave * 0.6} ${-152 - wave}`} fill="none" stroke="#2563EB" strokeWidth={42} strokeLinecap="round" />
          {/* Right hand with thumb */}
          <g transform={`translate(${200 + wave * 0.6}, ${-164 - wave}) rotate(${14 + wave * 0.7})`}>
            <circle cx={0} cy={0} r={25} fill="#F1C27D" stroke="#1E293B" strokeWidth={6} />
            <ellipse cx={-22} cy={4} rx={11} ry={8} fill="#F1C27D" stroke="#1E293B" strokeWidth={5} />
          </g>
          {/* Playful wave accent lines */}
          <path d={`M ${238 + wave * 0.6} ${-190 - wave} Q ${252 + wave * 0.6} ${-168 - wave} ${240 + wave * 0.6} ${-144 - wave}`} fill="none" stroke="#1E293B" strokeWidth={4.5} strokeLinecap="round" />

          {/* Left gesturing arm (matching thick black outline + blue sleeve + hand!) */}
          <path d={`M -72 48 Q -156 96 ${-158 - leftGesture * 0.4} ${176 + leftGesture}`} fill="none" stroke="#1E293B" strokeWidth={54} strokeLinecap="round" />
          <path d={`M -72 48 Q -156 96 ${-158 - leftGesture * 0.4} ${176 + leftGesture}`} fill="none" stroke="#2563EB" strokeWidth={42} strokeLinecap="round" />
          <circle cx={-158 - leftGesture * 0.4} cy={186 + leftGesture} r={24} fill="#F1C27D" stroke="#1E293B" strokeWidth={6} />

          {/* Torso sweater */}
          <path d="M -135 220 Q -120 0 0 -10 Q 120 0 135 220 Z" fill="#2563EB" stroke="#1E293B" strokeWidth={6} />
          {/* Sweater accent stripe */}
          <path d="M -112 108 L 112 108" stroke="#60A5FA" strokeWidth={18} strokeLinecap="butt" opacity={0.55} />
          {/* Collar & neck */}
          <rect x={-24} y={-40} width={48} height={42} rx={12} fill="#E2AE69" stroke="#1E293B" strokeWidth={5} />
          <polygon points="-40,-8 0,36 40,-8" fill="#FFFFFF" stroke="#1E293B" strokeWidth={5} />

          {/* Ears with inner line detail */}
          <circle cx={-104} cy={-114} r={20} fill="#F1C27D" stroke="#1E293B" strokeWidth={6} />
          <path d="M -108 -120 Q -100 -114 -108 -108" fill="none" stroke="#1E293B" strokeWidth={3.5} strokeLinecap="round" />
          <circle cx={104} cy={-114} r={20} fill="#F1C27D" stroke="#1E293B" strokeWidth={6} />
          <path d="M 108 -120 Q 100 -114 108 -108" fill="none" stroke="#1E293B" strokeWidth={3.5} strokeLinecap="round" />

          {/* Head */}
          <circle cx={0} cy={-120} r={104} fill="#F1C27D" stroke="#1E293B" strokeWidth={6} />
          {/* Geometric hair cap covering top dome cleanly */}
          <path d="M -105 -126 A 105 105 0 0 1 105 -126 Q 48 -172 -22 -162 Q -72 -152 -105 -126 Z" fill="#1E293B" />

          {/* Expressive eyebrows */}
          <path d={`M -54 ${-150 + browLift} Q -34 ${-160 + browLift} -16 ${-150 + browLift}`} fill="none" stroke="#1E293B" strokeWidth={6.5} strokeLinecap="round" />
          <path d={`M 16 ${-150 + browLift} Q 34 ${-160 + browLift} 54 ${-150 + browLift}`} fill="none" stroke="#1E293B" strokeWidth={6.5} strokeLinecap="round" />

          {/* Glossy expressive eyes */}
          {blink ? (
            <>
              <line x1={-48} y1={-122} x2={-20} y2={-122} stroke="#1E293B" strokeWidth={6} strokeLinecap="round" />
              <line x1={20} y1={-122} x2={48} y2={-122} stroke="#1E293B" strokeWidth={6} strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx={-34} cy={-122} r={12.5} fill="#1E293B" />
              <circle cx={-30} cy={-126} r={4} fill="#FFFFFF" />
              <circle cx={34} cy={-122} r={12.5} fill="#1E293B" />
              <circle cx={38} cy={-126} r={4} fill="#FFFFFF" />
            </>
          )}
          {/* Subtle nose & warm cheek dots */}
          <path d="M -2 -106 Q 6 -98 -2 -94" fill="none" stroke="#1E293B" strokeWidth={4} strokeLinecap="round" />
          <ellipse cx={-62} cy={-96} rx={12} ry={6} fill="#F43F5E" opacity={0.28} />
          <ellipse cx={62} cy={-96} rx={12} ry={6} fill="#F43F5E" opacity={0.28} />

          {/* Live Lip-Sync Mouth */}
          <MouthSvg shape={mouth} cx={0} cy={-68} scale={1.35} color="#1E293B" />
        </g>
      </svg>
    </div>
  );
};

export const CHARACTER_PARTS: Record<string, React.FC<PartProps<never>>> = {
  "shadow-puppets": ShadowPuppets as React.FC<PartProps<never>>,
  "visual-novel": VisualNovel as React.FC<PartProps<never>>,
  "rubber-hose": RubberHose as React.FC<PartProps<never>>,
  "flat-cartoon": FlatCartoon as React.FC<PartProps<never>>,
};
