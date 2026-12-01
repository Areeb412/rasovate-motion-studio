import { describe, expect, it } from "vitest";
import { bare, beatWords, wordFrame } from "../../src/plan/words";
import fixture from "../fixtures/spike_b1.json";

describe("word timing helpers", () => {
  it("rounds word times to the nearest frame", () => {
    expect(wordFrame(0.3, 30)).toBe(9);
    expect(wordFrame(1.0166, 30)).toBe(30);
  });

  it("splits words into beats with relative times and no word lost or doubled", () => {
    const all = fixture.word_times;
    const parts = fixture.beats.map((b) => beatWords(all, b.from, b.to));
    expect(parts.flat().length).toBe(all.length);
    expect(parts[1][0].s).toBeCloseTo(all.find((w) => w.w === "Here")!.s - 5, 3);
    for (const p of parts) for (const w of p) expect(w.s).toBeGreaterThanOrEqual(0);
  });

  it("normalises punctuation and case for matching, keeps Devanagari letters", () => {
    expect(bare("Stuck.")).toBe("stuck");
    expect(bare("works:")).toBe("works");
    // Devanagari vowel signs and virama are combining marks (\p{M}); they must survive.
    expect(bare("सिस्टम,")).toBe("सिस्टम");
    expect(bare("Écrire!")).toBe("écrire");
  });

  it("every on-screen word in the fixture comes from the script (grounding)", () => {
    const scriptWords = new Set(fixture.script.split(/\s+/).map(bare));
    for (const w of fixture.word_times) expect(scriptWords.has(bare(w.w))).toBe(true);
  });
});
