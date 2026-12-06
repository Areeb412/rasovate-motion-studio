import { describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { UsageLedger } from "../../src/jobs/ledger";
import { Checkpoints } from "../../src/jobs/state";
import { canonical, sha } from "../../src/jobs/util";

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "ms-test-"));

describe("usage ledger", () => {
  it("records each key once and survives a restart", () => {
    const f = path.join(tmp(), "ledger.jsonl");
    const a = new UsageLedger(f);
    a.record({ key: "k1", kind: "codex_run", job_id: "j" });
    a.record({ key: "k1", kind: "codex_run", job_id: "j" });
    a.record({ key: "k2", kind: "image_call", job_id: "j" });
    const b = new UsageLedger(f);
    expect(b.count("codex_run", "j")).toBe(1);
    expect(b.count("image_call")).toBe(1);
    expect(b.allow("image_call", "j", 1)).toBe(false);
    expect(b.allow("codex_run", "j", 2)).toBe(true);
  });
});

describe("checkpoints", () => {
  it("skips finished stages with the same input and re-runs later stages after a change", async () => {
    const d = tmp();
    let runs = 0;
    const cp = new Checkpoints(d, "j");
    await cp.run("plan", "h1", async () => ++runs, () => -1);
    await cp.run("render", "r1", async () => ++runs, () => -1);
    const again = new Checkpoints(d, "j");
    expect(await again.run("plan", "h1", async () => ++runs, () => -1)).toBe(-1);
    expect(await again.run("render", "r1", async () => ++runs, () => -1)).toBe(-1);
    expect(runs).toBe(2);
    await again.run("plan", "h2", async () => ++runs, () => -1);
    expect(again.state.stages.render).toBeUndefined();
  });
  it("records a failure and refuses to run after cancel", async () => {
    const d = tmp();
    const cp = new Checkpoints(d, "j");
    await expect(cp.run("render", "x", async () => { throw new Error("boom"); }, () => 0)).rejects.toThrow("boom");
    expect(cp.state.stages.render?.status).toBe("failed");
    cp.cancel();
    await expect(cp.run("join", "y", async () => 1, () => 0)).rejects.toThrow("cancelled");
  });
});

describe("hashing", () => {
  it("is independent of key order", () => {
    expect(canonical({ b: 1, a: [2, { d: 1, c: 2 }] })).toBe('{"a":[2,{"c":2,"d":1}],"b":1}');
    expect(sha({ a: 1, b: 2 })).toBe(sha({ b: 2, a: 1 }));
  });
});

describe("keyframe forcing for lossless beat splits", () => {
  it("inserts -force_key_frames before the output path of an x264 encode only", async () => {
    const { forceKeyframes } = await import("../../src/render/remotion");
    expect(forceKeyframes(["-i", "in", "-c:v", "libx264", "out.mp4"], [0, 2.3333])).toEqual(["-i", "in", "-c:v", "libx264", "-force_key_frames", "0.0000,2.3333", "out.mp4"]);
    expect(forceKeyframes(["-i", "a.wav", "-c:a", "aac", "out.m4a"], [1])).toEqual(["-i", "a.wav", "-c:a", "aac", "out.m4a"]);
  });
});

describe("intermediate encode", () => {
  it("disables B-frames once, only for the video encode", async () => {
    const { noBFrames } = await import("../../src/render/remotion");
    expect(noBFrames(["-c:v", "libx264", "out.mp4"])).toEqual(["-c:v", "libx264", "-bf", "0", "out.mp4"]);
    expect(noBFrames(["-c:v", "libx264", "-bf", "2", "out.mp4"])).toEqual(["-c:v", "libx264", "-bf", "2", "out.mp4"]);
  });
});
