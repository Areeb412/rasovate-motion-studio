import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import fixtures from "../fixtures/shorts_specs.json";
import {
  SHORTS_PACK_MAP,
  SHORTS_PART_MAP,
  compileShortsJob,
  marketChangePct,
  validateShortsSpec,
  versusScore,
  type ShortsFormat,
} from "../../src/formats/shorts";
import { listPacks, loadPack } from "../../src/packs/load";
import { compileCard } from "../../src/packs/card";
import { lintPackNever } from "../../src/packs/never_lint";
import { CORE_PART_NAMES } from "../../src/build/registry_node";
import { critique } from "../../src/plan/critic";

const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

const ALL_FORMATS = Object.keys(SHORTS_PACK_MAP) as ShortsFormat[];

describe("B4 Shorts format packs & structured data grounding", () => {
  it("ships all 11 Shorts format packs compiled from card.md with registered parts and WCAG contrast", () => {
    const ids = listPacks().map((p) => p.id);
    const reg = new Set<string>(CORE_PART_NAMES);
    expect(ALL_FORMATS.length).toBe(11);
    for (const fmt of ALL_FORMATS) {
      const id = SHORTS_PACK_MAP[fmt];
      expect(ids).toContain(id);
      expect(reg.has(SHORTS_PART_MAP[fmt]), `unregistered part ${SHORTS_PART_MAP[fmt]}`).toBe(true);
      const dir = path.resolve("packs", id);
      for (const f of ["card.md", "pack.json", "tokens.json", "motion.json", "never.json", "prompt.md"]) {
        expect(fs.existsSync(path.join(dir, f)), `${id}/${f}`).toBe(true);
      }
      const compiled = compileCard(fs.readFileSync(path.join(dir, "card.md"), "utf8"));
      const onDisk = loadPack(id);
      expect(compiled.pack).toEqual(onDisk);
      expect(lintPackNever(onDisk).errors).toEqual([]);
      for (const part of onDisk.parts) expect(reg.has(part), `${id}: unknown part ${part}`).toBe(true);
      expect(contrast(onDisk.tokens.colors.ink, onDisk.tokens.colors.bg), `${id} ink/bg`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(onDisk.tokens.colors.ink, onDisk.tokens.colors.surface), `${id} ink/surface`).toBeGreaterThanOrEqual(4.5);
      const at = onDisk.tokens.colors.accentText ?? onDisk.tokens.colors.accent;
      expect(contrast(at, onDisk.tokens.colors.bg), `${id} accentText/bg`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("compiles all 11 structured Shorts fixtures into critic-clean Jobs and BeatPlans", () => {
    const reg = new Set<string>(CORE_PART_NAMES);
    for (const fmt of ALL_FORMATS) {
      const raw = (fixtures as Record<string, unknown>)[fmt];
      expect(raw, `missing fixture for ${fmt}`).toBeDefined();
      const compiled = compileShortsJob(raw);
      const pack = loadPack(compiled.packId);
      const res = critique(compiled.plan, compiled.job, pack, reg);
      expect(res.errors, `${fmt} critic errors`).toEqual([]);
      expect(compiled.plan.beats.length).toBeGreaterThanOrEqual(1);
      expect(compiled.plan.beats[0].parts[0].part).toBe(SHORTS_PART_MAP[fmt]);
    }
  });

  it("computes Market Tape % change and Versus Split score strictly from supplied data", () => {
    expect(marketChangePct((fixtures["market-tape"] as { candles: { o: number; c: number }[] }).candles)).toBe(-28);
    expect(versusScore((fixtures["versus-split"] as { stats: { winner: "left" | "right" | "tie" }[] }).stats)).toEqual({
      left: 2,
      right: 1,
      winnerSide: "left",
    });
  });

  it("refuses invented numbers, placeholders, contradictions, and missing metrics", () => {
    // Placeholder text rejected
    expect(() =>
      validateShortsSpec({ ...fixtures["myth-or-fact"], explanation: "TBD later" }),
    ).toThrow(/placeholder/i);
    expect(() =>
      validateShortsSpec({ ...fixtures["quiz-countdown"], fact: "??? unknown" }),
    ).toThrow(/placeholder/i);

    // Market tape: contradictory percentage rejected & invalid OHLC high < open rejected
    expect(() =>
      validateShortsSpec({ ...fixtures["market-tape"], changePct: 99 }),
    ).toThrow(/contradicts OHLC/i);
    expect(() =>
      validateShortsSpec({
        ...fixtures["market-tape"],
        candles: [
          { o: 100, h: 90, l: 80, c: 95 },
          { o: 95, h: 100, l: 90, c: 92 },
          { o: 92, h: 95, l: 88, c: 90 },
          { o: 90, h: 92, l: 85, c: 88 },
        ],
      }),
    ).toThrow(/high/i);

    // Isotype: highlightCount > total rejected
    expect(() =>
      validateShortsSpec({ ...fixtures["isotype"], highlightCount: 20, total: 15 }),
    ).toThrow(/highlightCount/i);

    // Quiz: out-of-range correctIndex or questionNumber > totalQuestions rejected
    expect(() =>
      validateShortsSpec({ ...fixtures["quiz-countdown"], correctIndex: 5 }),
    ).toThrow();
    expect(() =>
      validateShortsSpec({ ...fixtures["quiz-countdown"], questionNumber: 12, totalQuestions: 10 }),
    ).toThrow(/exceed totalQuestions/i);

    // Top 5: duplicate rank or missing metric rejected
    expect(() =>
      validateShortsSpec({
        ...fixtures["top5-countdown"],
        items: [
          { rank: 1, title: "A", metric: "100 m" },
          { rank: 1, title: "B", metric: "200 m" },
          { rank: 3, title: "C", metric: "300 m" },
        ],
      }),
    ).toThrow(/duplicate rank/i);

    // Live leaderboard: NaN or all-zero rejected
    expect(() =>
      validateShortsSpec({
        ...fixtures["live-leaderboard"],
        entries: [
          { label: "A", value: 0 },
          { label: "B", value: 0 },
          { label: "C", value: 0 },
        ],
      }),
    ).toThrow(/non-zero/i);

    // Recipe steps: negative/zero duration rejected
    expect(() =>
      validateShortsSpec({
        ...fixtures["recipe-steps"],
        steps: [
          { step: 1, text: "Mix", durationSec: 0 },
          { step: 2, text: "Cook", durationSec: 30 },
        ],
      }),
    ).toThrow();
  });
});
