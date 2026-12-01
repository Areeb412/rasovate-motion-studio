import React from "react";
import { Composition, Sequence } from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { wipe } from "@remotion/transitions/wipe";
import { ensureFonts } from "../fonts/fonts";
import { beatWords, WordTime } from "../plan/words";
import { FlatBeat } from "./spike/FlatBeat";
import { BlueprintBeat } from "./spike/BlueprintBeat";
import { GlossyBeat3D } from "./spike/GlossyBeat3D";
import fixture from "../../tests/fixtures/spike_b1.json";

ensureFonts();

const FPS = 30;
const W = 1080;
const H = 1920;
const words = fixture.word_times as WordTime[];
const B = fixture.beats;
const bw = (i: number) => beatWords(words, B[i].from, B[i].to);
const TR = 8; // transition frames; each non-last beat is extended by TR so beat starts stay on their word times

const SpikeReel: React.FC<{ shadows: boolean }> = ({ shadows }) => (
  <TransitionSeries>
    <TransitionSeries.Sequence durationInFrames={150 + TR}>
      <FlatBeat words={bw(0)} emphasis={B[0].emphasis} />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={wipe({ direction: "from-bottom" })} timing={linearTiming({ durationInFrames: TR })} />
    <TransitionSeries.Sequence durationInFrames={150 + TR}>
      <BlueprintBeat words={bw(1)} emphasis={B[1].emphasis} />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={wipe({ direction: "from-bottom" })} timing={linearTiming({ durationInFrames: TR })} />
    <TransitionSeries.Sequence durationInFrames={150}>
      <GlossyBeat3D words={bw(2)} emphasis={B[2].emphasis} shadows={shadows} />
    </TransitionSeries.Sequence>
  </TransitionSeries>
);

export const Root: React.FC = () => (
  <>
    <Composition id="SpikeFlat" component={FlatBeat} durationInFrames={150} fps={FPS} width={W} height={H} defaultProps={{ words: bw(0), emphasis: B[0].emphasis }} />
    <Composition id="SpikeBlueprint" component={BlueprintBeat} durationInFrames={150} fps={FPS} width={W} height={H} defaultProps={{ words: bw(1), emphasis: B[1].emphasis }} />
    <Composition id="Spike3D" component={GlossyBeat3D} durationInFrames={150} fps={FPS} width={W} height={H} defaultProps={{ words: bw(2), emphasis: B[2].emphasis, shadows: true }} />
    <Composition id="Spike15s" component={SpikeReel} durationInFrames={450} fps={FPS} width={W} height={H} defaultProps={{ shadows: true }} />
    <Composition
      id="Spike3DNoShadow"
      component={(p: { words: WordTime[]; emphasis: string }) => (
        <Sequence>
          <GlossyBeat3D {...p} shadows={false} />
        </Sequence>
      )}
      durationInFrames={150}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{ words: bw(2), emphasis: B[2].emphasis }}
    />
  </>
);
