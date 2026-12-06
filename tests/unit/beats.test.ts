import { describe, expect, it } from "vitest";
import { planBeats } from "../../src/plan/beats";
import job from "../../contracts/engine_v1/fixtures/job_30s.json";

const words = job.word_times;

describe("beat planner", () => {
  const beats = planBeats(words, { duration: job.duration_s });

  it("covers every word exactly once, in order", () => {
    const idx = beats.flatMap((b) => Array.from({ length: b.last - b.first + 1 }, (_, k) => b.first + k));
    expect(idx).toEqual(words.map((_, i) => i));
  });

  it("is continuous from 0 to the job duration", () => {
    expect(beats[0].from).toBe(0);
    for (let i = 1; i < beats.length; i++) expect(beats[i].from).toBe(beats[i - 1].to);
    expect(beats[beats.length - 1].to).toBeCloseTo(job.duration_s, 3);
  });

  it("keeps spoken spans between 1.5 s and about 3 s", () => {
    for (const b of beats) {
      const spoken = words[b.last].e - words[b.first].s;
      expect(spoken).toBeGreaterThanOrEqual(1.5 - 1e-9);
      expect(spoken).toBeLessThanOrEqual(4.0);
    }
  });

  it("prefers punctuation boundaries", () => {
    const atPunct = beats.slice(0, -1).filter((b) => /[.,!?;:]$/.test(words[b.last].w)).length;
    expect(atPunct / (beats.length - 1)).toBeGreaterThan(0.6);
  });

  it("splits a long phrase with no punctuation at its largest pause", () => {
    const long = Array.from({ length: 20 }, (_, i) => ({ w: `w${i}`, s: i * 0.3 + (i >= 10 ? 0.5 : 0), e: i * 0.3 + 0.25 + (i >= 10 ? 0.5 : 0) }));
    const b = planBeats(long);
    expect(b.length).toBeGreaterThanOrEqual(2);
    expect(b[0].last).toBe(9); // the 0.55 s gap after w9
  });

  it("handles Devanagari sentence ends and a single short phrase", () => {
    const hi = [
      { w: "यह", s: 0, e: 0.3 }, { w: "सिस्टम", s: 0.35, e: 0.9 }, { w: "काम", s: 0.95, e: 1.3 }, { w: "करता", s: 1.35, e: 1.7 }, { w: "है।", s: 1.75, e: 2.0 },
      { w: "फिर", s: 2.4, e: 2.7 }, { w: "आप", s: 2.75, e: 3.0 }, { w: "देखें", s: 3.05, e: 3.6 }, { w: "कैसे।", s: 3.65, e: 4.2 },
    ];
    const b = planBeats(hi);
    expect(b[0].last).toBe(4);
    expect(planBeats([{ w: "Hi.", s: 0, e: 0.4 }])).toHaveLength(1);
  });
});
