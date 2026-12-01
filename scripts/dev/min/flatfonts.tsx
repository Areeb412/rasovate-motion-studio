import React from "react";
import { Composition, registerRoot } from "remotion";
import { FlatBeat } from "../../../src/remotion/spike/FlatBeat";
import { beatWords, WordTime } from "../../../src/plan/words";
import { ensureFonts } from "../../../src/fonts/fonts";
import fixture from "../../../tests/fixtures/spike_b1.json";

ensureFonts();
const words = beatWords(fixture.word_times as WordTime[], 0, 5);
registerRoot(() => <Composition id="Flat" component={FlatBeat} durationInFrames={150} fps={30} width={1080} height={1920} defaultProps={{ words, emphasis: "stuck" }} />);
