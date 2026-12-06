import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { lintPart } from "../../src/build/lint";

const good = `import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { PartProps } from "../../core";
export const Badge: React.FC<PartProps<{ label: string; at?: number }>> = ({ props, tokens, box }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const p = spring({ frame: f - Math.round((props.at ?? 0) * fps), fps });
  return <div style={{ position: "absolute", left: box.x, top: box.y, color: tokens.colors.ink, transform: \`translateY(\${(1 - p) * 40}px)\` }}><span data-text-slot="badge-label">{props.label}</span></div>;
};`;

describe("part lint (doc 29 s8)", () => {
  it("passes a clean part", () => {
    expect(lintPart(good, "badge")).toEqual({ ok: true, errors: [] });
  });
  it.each([
    ['fetch("https://x")', /network: fetch/],
    ["Math.random()", /Math.random/],
    ["new Date()", /Date/],
    ["setTimeout(() => 1, 5)", /timers/],
    ["eval('1')", /eval/],
    ["localStorage.getItem('a')", /storage/],
  ])("rejects %s", (snippet, re) => {
    const src = good.replace("const f = useCurrentFrame();", `const f = useCurrentFrame(); ${snippet};`);
    expect(lintPart(src, "bad").errors.join("\n")).toMatch(re);
  });
  it("rejects disallowed imports and hard-coded words", () => {
    expect(lintPart(`import axios from "axios";\n${good}`, "bad").errors.join("\n")).toMatch(/import not allowed: axios/);
    expect(lintPart(good.replace("{props.label}", "Buy now"), "bad").errors.join("\n")).toMatch(/hard-coded text "Buy now"/);
  });
  it("rejects syntax errors", () => {
    expect(lintPart("export const X = () => <div>", "bad").errors[0]).toMatch(/^syntax/);
  });
  it("the core parts themselves pass the same text rule", () => {
    const core = fs.readFileSync("src/remotion/parts/core.tsx", "utf8");
    const res = lintPart(core.replace('import type { Tokens, Motion } from "../../packs/types";', "").replace('import type { Box } from "../../plan/zones";', ""), "core");
    expect(res.errors.filter((e) => /hard-coded text|forbidden/.test(e))).toEqual([]);
  });
});
