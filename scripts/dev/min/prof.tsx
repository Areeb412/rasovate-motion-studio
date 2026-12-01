// Profiling entry: bare page vs each spike beat, same fixture.
import React from "react";
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame } from "remotion";
import { FlatBeat } from "../../../src/remotion/spike/FlatBeat";
import { BlueprintBeat } from "../../../src/remotion/spike/BlueprintBeat";
import { GlossyBeat3D } from "../../../src/remotion/spike/GlossyBeat3D";
import { KineticHeadline } from "../../../src/remotion/parts/KineticHeadline";
import { beatWords, WordTime } from "../../../src/plan/words";
import { ensureFonts } from "../../../src/fonts/fonts";
import fixture from "../../../tests/fixtures/spike_b1.json";

ensureFonts();
const all = fixture.word_times as WordTime[];
const w0 = beatWords(all, 0, 5), w1 = beatWords(all, 5, 10), w2 = beatWords(all, 10, 15);

const Bare: React.FC = () => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ background: "#F7F4EE", color: "#1C2140", fontSize: 90, fontFamily: "Inter", padding: 80 }}>frame {f}</AbsoluteFill>;
};
const HeadlineOnly: React.FC = () => (
  <AbsoluteFill style={{ background: "#F7F4EE" }}>
    <div style={{ position: "absolute", left: 80, top: 270 }}>
      <KineticHeadline words={w0} emphasis="stuck" maxWidth={840} style={{ font: "Inter", size: 92, weight: 800, color: "#1C2140" }} />
    </div>
  </AbsoluteFill>
);
const P = { fps: 30, width: 1080, height: 1920, durationInFrames: 150 };
registerRoot(() => (
  <>
    <Composition id="Bare" component={Bare} {...P} />
    <Composition id="Headline" component={HeadlineOnly} {...P} />
    <Composition id="Flat" component={FlatBeat} {...P} defaultProps={{ words: w0, emphasis: "stuck" }} />
    <Composition id="Blueprint" component={BlueprintBeat} {...P} defaultProps={{ words: w1, emphasis: "works:" }} />
    <Composition id="Glossy" component={GlossyBeat3D} {...P} defaultProps={{ words: w2, emphasis: "sleep.", shadows: true }} />
    <Composition id="G-noShadow" component={GlossyBeat3D} {...P} defaultProps={{ words: w2, emphasis: "sleep.", shadows: false }} />
    <Composition id="G-noEnv" component={GlossyBeat3D} {...P} defaultProps={{ words: w2, emphasis: "sleep.", shadows: true, env: false }} />
    <Composition id="G-bare3d" component={GlossyBeat3D} {...P} defaultProps={{ words: w2, emphasis: "sleep.", shadows: false, env: false }} />
    <Composition id="G-scale1" component={GlossyBeat3D} {...P} defaultProps={{ words: w2, emphasis: "sleep.", shadows: true, plateScale: 1 }} />
    <Composition id="G-scale035" component={GlossyBeat3D} {...P} defaultProps={{ words: w2, emphasis: "sleep.", shadows: true, plateScale: 0.35 }} />
  </>
));
