// The generic reel: one Remotion composition, each beat a <Sequence> holding a BeatView.
// Chunk renders use frameRange = one beat; the beat starts/ends are frame-exact from the plan.
import React from "react";
import { AbsoluteFill, Sequence, useVideoConfig } from "remotion";
import type { BeatPlan, SafeZones, WordTime } from "../../../contracts/engine_v1/schema";
import type { Pack } from "../../packs/types";
import { contentArea } from "../../plan/zones";
import { BeatView } from "./BeatView";
import { beatFrames } from "./frames";

export type MotionReelProps = {
  plan: BeatPlan;
  words: WordTime[];
  pack: Pack;
  zones: SafeZones;
  platforms: string[];
  fps?: number;
  /** emit QA probe logs (doc 29 s7) */
  qa?: boolean;
};


export const MotionReel: React.FC<MotionReelProps> = ({ plan, words, pack, zones, platforms, qa = false }) => {
  const { fps, width, height } = useVideoConfig();
  const area = contentArea({ w: width, h: height, fps: 30 }, zones, platforms); // geometry only; fps unused
  return (
    <AbsoluteFill style={{ background: pack.tokens.colors.bg }}>
      {plan.beats.map((b) => {
        const { start, duration } = beatFrames(b, fps);
        return (
          <Sequence key={b.id} from={start} durationInFrames={duration} name={`beat-${b.id}`}>
            <BeatView beat={b} words={words} pack={pack} area={area} qa={qa} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
