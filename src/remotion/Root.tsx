import React from "react";
import { Composition, useVideoConfig } from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { wipe } from "@remotion/transitions/wipe";
import { ensureFonts } from "../fonts/fonts";
import { beatWords, WordTime } from "../plan/words";
import { FlatBeat } from "./spike/FlatBeat";
import { BlueprintBeat } from "./spike/BlueprintBeat";
import { GlossyBeat3D } from "./spike/GlossyBeat3D";
import fixture from "../../tests/fixtures/spike_b1.json";
import { MotionReel, type MotionReelProps } from "./reel/MotionReel";
import { PartPreview, type PartPreviewProps } from "./reel/PartPreview";
import { StillSlide, type StillSlideProps } from "./stills/StillSlide";
import { AnimatedOffer, type AnimatedOfferProps } from "./stills/AnimatedOffer";
import jobFixture from "../../contracts/engine_v1/fixtures/job_30s.json";
import packFixture from "../../packs/core-flat/pack.json";
import { Job, SafeZones } from "../../contracts/engine_v1/schema";
import { Pack } from "../packs/types";
import { planScenes } from "../plan/scene";

ensureFonts();

/** Final renders are 30 fps (engine contract). Drafts pass { fps: 15 }: same timing in seconds, half the frames. */
const FINAL_FPS = 30;
const W = 1080;
const H = 1920;
const words = fixture.word_times as WordTime[];
const B = fixture.beats;
const bw = (i: number) => beatWords(words, B[i].from, B[i].to);
const BEAT_S = 5;
const TR_S = 8 / 30; // transition length; each non-last beat is extended by it so beat starts stay on their word times

type FpsProps = { fps?: number };
const fpsMeta = (props: object, seconds: number) => {
  const fps = (props as FpsProps).fps ?? FINAL_FPS;
  return { fps, durationInFrames: Math.round(seconds * fps) };
};

const SpikeReel: React.FC<FpsProps & { shadows: boolean; plateScale?: number }> = ({ shadows, plateScale }) => {
  const { fps } = useVideoConfig();
  const beat = Math.round(BEAT_S * fps);
  const tr = Math.round(TR_S * fps);
  return (
    <TransitionSeries>
      <TransitionSeries.Sequence durationInFrames={beat + tr}>
        <FlatBeat words={bw(0)} emphasis={B[0].emphasis} />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={wipe({ direction: "from-bottom" })} timing={linearTiming({ durationInFrames: tr })} />
      <TransitionSeries.Sequence durationInFrames={beat + tr}>
        <BlueprintBeat words={bw(1)} emphasis={B[1].emphasis} />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={wipe({ direction: "from-bottom" })} timing={linearTiming({ durationInFrames: tr })} />
      <TransitionSeries.Sequence durationInFrames={beat}>
        <GlossyBeat3D words={bw(2)} emphasis={B[2].emphasis} shadows={shadows} plateScale={plateScale} />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  );
};

const NoShadow3D: React.FC<FpsProps & { words: WordTime[]; emphasis: string }> = (p) => <GlossyBeat3D {...p} shadows={false} />;

const fxJob = Job.parse(jobFixture);
const fxPack = Pack.parse(packFixture);
const reelDefaults: MotionReelProps = {
  plan: planScenes(fxJob, fxPack),
  words: fxJob.word_times,
  pack: fxPack,
  zones: SafeZones.parse(fxJob.safe_zones),
  platforms: fxJob.platforms,
};

const previewDefaults: PartPreviewProps = { part: "stat", props: { value: "five", label: "posts", at: 0.2 }, pack: fxPack, box: { x: 64, y: 500, w: 856, h: 700 }, seconds: 3 };
const stillDefaults: StillSlideProps & { width?: number; height?: number; seconds?: number } = {
  kind: "carousel",
  pack: fxPack,
  slide: { role: "hook", headline: "One script becomes five posts", body: "Built in your brand pack." },
  slideIndex: 0,
  slideTotal: 1,
  grammar: "how-to",
  width: 1080,
  height: 1350,
  seconds: 3,
};
const offerDefaults: AnimatedOfferProps & { width?: number; height?: number } = {
  spec: {
    id: "offer_default",
    client_id: "default",
    style_pack: "core-flat",
    type: "countdown",
    aspect: "4:5",
    duration_s: 5,
    brand_name: "RASOVATE",
    headline: "BLACK FRIDAY STUDIO PASS",
    offerBadge: "40% OFF",
    promoCode: "STUDIO40",
    ctaLabel: "CLAIM NOW",
    batteryStartPct: 18,
    winIndex: 0,
  },
  pack: fxPack,
  width: 1080,
  height: 1350,
};

export const Root: React.FC = () => (
  <>
    <Composition
      id="StillSlide"
      component={StillSlide}
      durationInFrames={90}
      fps={FINAL_FPS}
      width={1080}
      height={1350}
      defaultProps={stillDefaults}
      calculateMetadata={({ props }) => ({
        width: (props as { width?: number }).width ?? 1080,
        height: (props as { height?: number }).height ?? 1350,
        fps: FINAL_FPS,
        durationInFrames: Math.max(1, Math.round(((props as { seconds?: number }).seconds ?? 3) * FINAL_FPS)),
      })}
    />
    <Composition
      id="AnimatedOffer"
      component={AnimatedOffer}
      durationInFrames={150}
      fps={FINAL_FPS}
      width={1080}
      height={1350}
      defaultProps={offerDefaults}
      calculateMetadata={({ props }) => ({
        width: (props as { width?: number }).width ?? 1080,
        height: (props as { height?: number }).height ?? 1350,
        fps: FINAL_FPS,
        durationInFrames: Math.max(30, Math.round((props.spec?.duration_s ?? 5) * FINAL_FPS)),
      })}
    />
    <Composition
      id="PartPreview"
      component={PartPreview}
      durationInFrames={90}
      fps={FINAL_FPS}
      width={W}
      height={H}
      defaultProps={previewDefaults}
      calculateMetadata={({ props }) => ({ durationInFrames: Math.round((props.seconds ?? 3) * FINAL_FPS) })}
    />
    <Composition
      id="MotionReel"
      component={MotionReel}
      durationInFrames={30}
      fps={FINAL_FPS}
      width={W}
      height={H}
      defaultProps={reelDefaults}
      calculateMetadata={({ props }) => {
        const fps = props.fps ?? props.plan.canvas.fps;
        const last = props.plan.beats[props.plan.beats.length - 1];
        return { fps, width: props.plan.canvas.w, height: props.plan.canvas.h, durationInFrames: Math.max(1, Math.round(last.to * fps)) };
      }}
    />
    <Composition id="SpikeFlat" component={FlatBeat} durationInFrames={150} fps={FINAL_FPS} width={W} height={H} defaultProps={{ words: bw(0), emphasis: B[0].emphasis }} calculateMetadata={({ props }) => fpsMeta(props, BEAT_S)} />
    <Composition id="SpikeBlueprint" component={BlueprintBeat} durationInFrames={150} fps={FINAL_FPS} width={W} height={H} defaultProps={{ words: bw(1), emphasis: B[1].emphasis }} calculateMetadata={({ props }) => fpsMeta(props, BEAT_S)} />
    <Composition id="Spike3D" component={GlossyBeat3D} durationInFrames={150} fps={FINAL_FPS} width={W} height={H} defaultProps={{ words: bw(2), emphasis: B[2].emphasis, shadows: true }} calculateMetadata={({ props }) => fpsMeta(props, BEAT_S)} />
    <Composition id="Spike3DNoShadow" component={NoShadow3D} durationInFrames={150} fps={FINAL_FPS} width={W} height={H} defaultProps={{ words: bw(2), emphasis: B[2].emphasis }} calculateMetadata={({ props }) => fpsMeta(props, BEAT_S)} />
    <Composition id="Spike15s" component={SpikeReel} durationInFrames={450} fps={FINAL_FPS} width={W} height={H} defaultProps={{ shadows: true }} calculateMetadata={({ props }) => fpsMeta(props, 3 * BEAT_S)} />
  </>
);
