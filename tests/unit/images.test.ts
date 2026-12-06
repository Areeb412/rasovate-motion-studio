// Codex image provider with a fake codex binary: rules in the prompt, cache by prompt hash, per-reel cap,
// sidecar, and fallback to the icon version when off or capped.
import { describe, expect, it, beforeEach } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { imageAssets, scrub, fullPrompt, RULES } from "../../src/assets/images";
import { UsageLedger } from "../../src/jobs/ledger";
import { Job, type BeatPlan } from "../../contracts/engine_v1/schema";
import { Pack } from "../../src/packs/types";
import packJson from "../../packs/core-flat/pack.json";

const pack = Pack.parse(packJson);
let root: string;
const mkJob = (over: Record<string, unknown> = {}) => Job.parse({ job_id: "img_t", client_id: "acme", duration_s: 4, style_pack: "core-flat", script: "A calm desk.", word_times: [{ w: "A", s: 0, e: 0.2 }], brand_kit: { brand_name: "Acme", glossary: [], image_gen_cap: 1 }, ...over });
const plan = (n: number): BeatPlan => ({
  contract: "engine_v1", job_id: "img_t", style_pack: "core-flat", pack_version: "0", canvas: { w: 1080, h: 1920, fps: 30 },
  beats: Array.from({ length: n }, (_, i) => ({ id: i + 1, from: i * 2, to: i * 2 + 2, words: "x", layout: "hero-top", parts: [{ part: "hero-image", props: { prompt: `a calm desk with a plant, variant ${i}`, at: 0.2, icon: "Lamp" } }], transition_in: "cut", sfx: [], images: [], notes: [] })),
});
const ctx = () => ({ dir: path.join(root, "jobs/x"), ledger: new UsageLedger(path.join(root, "ledger.jsonl")), registry: new Set<string>(), log: () => undefined, root });

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "ms-img-"));
  const bin = path.resolve("tests/fixtures/fake_codex/codex.sh");
  fs.chmodSync(bin, 0o755);
  process.env.MS_CODEX_BIN = bin;
  process.env.FAKE_CODEX_OUT = path.resolve("tests/golden/frames/SpikeFlat_20.png");
  process.env.FAKE_CODEX_NAME = "out.png";
  process.env.FAKE_CODEX_COUNT = path.join(root, "count");
  process.env.MS_CACHE_DIR = path.join(root, "cache");
  delete process.env.FAKE_CODEX_BAD_FIRST;
});

describe("image provider", () => {
  it("scrubs brand names and proper nouns and appends the content rules", () => {
    expect(scrub("a desk at Acme with a mug from Starbucks", ["Acme"])).toBe("a desk at with a mug from");
    expect(fullPrompt("a desk", "flat vector")).toBe(`a desk. flat vector. ${RULES}`);
  });
  it("generates within the cap, writes a sidecar, falls back to icons beyond the cap", async () => {
    const c = ctx();
    const r = await imageAssets(plan(2), mkJob(), pack, c);
    expect(r.images).toBe(1);
    expect(r.fallbacks).toEqual([expect.stringMatching(/beat 2: per-reel image cap reached \(1\) -> icon/)]);
    const hero = r.plan.beats[0].parts[0];
    expect(hero.part).toBe("hero-image");
    const side = JSON.parse(fs.readFileSync(path.join(root, "public", String(hero.props.src) + ".json"), "utf8"));
    expect(side).toMatchObject({ generator: "codex:codex_cli", licence: "generated" });
    expect(side.prompt).toContain("No real people");
    expect(r.plan.beats[1].parts[0]).toEqual({ part: "icon-cards", props: { items: [{ icon: "Lamp", at: 0.2 }], variant: "badge" } });
  });
  it("renders complete with image_gen off (icons, no Codex run)", async () => {
    const c = ctx();
    const r = await imageAssets(plan(2), mkJob({ image_gen: false }), pack, c);
    expect(r.images).toBe(0);
    expect(r.plan.beats.every((b) => b.parts[0].part === "icon-cards")).toBe(true);
    expect(c.ledger.count("codex_run")).toBe(0);
  });
  it("reuses the cached image for the same prompt (no new call)", async () => {
    await imageAssets(plan(1), mkJob(), pack, ctx());
    const again = await imageAssets(plan(1), mkJob({ job_id: "img_t2" }), pack, ctx());
    expect(again.images).toBe(0);
    expect(fs.readFileSync(process.env.FAKE_CODEX_COUNT!, "utf8").trim()).toBe("1");
  });
});
