import React from "react";
import { Composition, registerRoot } from "remotion";
import { GlossyBeat3D } from "../../../src/remotion/spike/GlossyBeat3D";
import { beatWords, WordTime } from "../../../src/plan/words";
import { ensureFonts } from "../../../src/fonts/fonts";
import fixture from "../../../tests/fixtures/spike_b1.json";

ensureFonts();
const words = beatWords(fixture.word_times as WordTime[], 10, 15);
registerRoot(() => <Composition id="Glossy" component={GlossyBeat3D} durationInFrames={150} fps={30} width={1080} height={1920} defaultProps={{ words, emphasis: "sleep.", shadows: true }} />);
