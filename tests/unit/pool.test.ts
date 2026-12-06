// Builder pool with a fake codex binary: ledger, cache, lint retry and library approval (test render off here;
// the real test render is covered by the quick render check).
import { describe, expect, it, beforeEach } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { builderPool, missingParts } from "../../src/build/pool";
import { UsageLedger } from "../../src/jobs/ledger";
import { Pack } from "../../src/packs/types";
import packJson from "../../packs/core-flat/pack.json";
import type { BeatPlan } from "../../contracts/engine_v1/schema";

const pack = Pack.parse(packJson);
const plan: BeatPlan = {
  contract: "engine_v1", job_id: "pool", style_pack: "core-flat", pack_version: "0", canvas: { w: 1080, h: 1920, fps: 30 },
  beats: [{ id: 1, from: 0, to: 2, words: "Five posts a day.", layout: "hero-top", parts: [{ part: "badge", props: { label: "posts", at: 0.2 }, spec: "a pill badge with one word" }], transition_in: "cut", sfx: [], images: [], notes: [] }],
};

let root: string;
const ctx = () => ({ dir: path.join(root, "jobs/x"), ledger: new UsageLedger(path.join(root, "ledger.jsonl")), registry: new Set<string>(pack.parts), log: () => undefined, root });

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "ms-pool-"));
  fs.mkdirSync(path.join(root, "skills/part-builder"), { recursive: true });
  fs.copyFileSync("skills/part-builder/SKILL.md", path.join(root, "skills/part-builder/SKILL.md"));
  fs.mkdirSync(path.join(root, "src/remotion/parts/library"), { recursive: true });
  fs.writeFileSync(path.join(root, "src/remotion/parts/library/manifest.json"), "[]");
  const bin = path.resolve("tests/fixtures/fake_codex/codex.sh");
  fs.chmodSync(bin, 0o755);
  process.env.MS_CODEX_BIN = bin;
  process.env.FAKE_CODEX_OUT = path.resolve("tests/fixtures/fake_codex/badge.tsx");
  process.env.FAKE_CODEX_COUNT = path.join(root, "count");
  process.env.MS_CACHE_DIR = path.join(root, "cache");
  delete process.env.FAKE_CODEX_BAD_FIRST;
});

describe("builder pool", () => {
  it("finds only parts the library lacks", () => {
    expect(missingParts(plan, new Set(pack.parts)).map((r) => r.name)).toEqual(["badge"]);
    expect(missingParts(plan, new Set([...pack.parts, "badge"]))).toEqual([]);
  });

  it("builds, lints, approves into the client library and records one Codex run", async () => {
    const c = ctx();
    const r = await builderPool({ clientId: "acme", testRender: false })(plan, pack, c);
    expect(r).toEqual({ built: ["badge"], failed: [] });
    const manifest = JSON.parse(fs.readFileSync(path.join(root, "src/remotion/parts/library/manifest.json"), "utf8"));
    expect(manifest[0]).toMatchObject({ name: "badge", client_id: "acme", file: "acme/badge.tsx", source: "builder-pool" });
    expect(fs.readFileSync(path.join(root, "src/remotion/parts/library/index.ts"), "utf8")).toContain('"badge": P_badge');
    expect(c.ledger.count("codex_run")).toBe(1);
    // same request again: served from the cache, no new Codex run
    fs.writeFileSync(path.join(root, "src/remotion/parts/library/manifest.json"), "[]");
    await builderPool({ clientId: "acme", testRender: false })(plan, pack, ctx());
    expect(fs.readFileSync(process.env.FAKE_CODEX_COUNT!, "utf8").trim()).toBe("1");
  });

  it("retries once with the lint errors when the first attempt fails the lint", async () => {
    process.env.FAKE_CODEX_BAD_FIRST = "1";
    const c = ctx();
    const r = await builderPool({ clientId: "acme", testRender: false })(plan, pack, c);
    expect(r.built).toEqual(["badge"]);
    expect(c.ledger.count("codex_run")).toBe(2);
  });
});
