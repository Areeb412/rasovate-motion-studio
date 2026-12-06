import { describe, expect, it } from "vitest";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import jobJson from "../../contracts/engine_v1/fixtures/job_30s.json";
import { Job, type BeatPlan } from "../../contracts/engine_v1/schema";
import { loadPack, listPacks } from "../../src/packs/load";
import { compileCard } from "../../src/packs/card";
import { lintPackNever } from "../../src/packs/never_lint";
import { CORE_PART_NAMES } from "../../src/build/registry_node";
import { critique, MAX_3D_BEATS } from "../../src/plan/critic";
import { detectRhubarb, visemeAtFrame, visemesFromWords, wavAmplitudeEnvelope } from "../../src/presenters/lipsync";
import {
  PLAN_PRESENTER_LIMITS,
  STOCK_PRESENTERS,
  listPresenters,
  registerOwnPhotoPresenter,
  resolveEligiblePresenter,
  revokeAndDeletePresenter,
} from "../../src/presenters/registry";
import { HeyGenAdapter, OPEN_TALKING_PHOTO_EVALUATION, evaluateOpenTalkingPhoto } from "../../src/presenters/adapters";

const B5_PACKS = ["studio-3d", "shadow-puppets", "visual-novel", "rubber-hose", "flat-cartoon"] as const;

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

/** Create a tiny valid 16-bit PCM WAV buffer in tmpdir for pure-Node amplitude envelope testing. */
function writeTestWav(file: string, seconds = 0.5, sampleRate = 8000): void {
  const numSamples = Math.floor(seconds * sampleRate);
  const dataSize = numSamples * 2;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(dataSize, 40);
  for (let i = 0; i < numSamples; i++) {
    const v = Math.round(Math.sin((2 * Math.PI * 440 * i) / sampleRate) * 16000);
    buf.writeInt16LE(v, 44 + i * 2);
  }
  fs.writeFileSync(file, buf);
}

describe("B5 3D, Character Story & Presenters", () => {
  it("ships all 5 compiled B5 packs with registered parts, WCAG AA contrast, and clean never-lint", () => {
    const ids = listPacks().map((p) => p.id);
    const reg = new Set<string>(CORE_PART_NAMES);
    for (const id of B5_PACKS) {
      expect(ids).toContain(id);
      const dir = path.resolve("packs", id);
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

  it("enforces <= 2 real 3D beats per reel in plan critic", () => {
    const pack = loadPack("studio-3d");
    const reg = new Set<string>(CORE_PART_NAMES);
    const job = Job.parse({
      ...jobJson,
      style_pack: "studio-3d",
      duration_s: 9,
      script: "Coffee globe phone teardown city skyline",
      word_times: [
        { w: "Coffee", s: 0.1, e: 0.6 },
        { w: "globe", s: 0.7, e: 1.2 },
        { w: "phone", s: 3.1, e: 3.6 },
        { w: "teardown", s: 3.7, e: 4.3 },
        { w: "city", s: 6.1, e: 6.6 },
        { w: "skyline", s: 6.7, e: 7.3 },
      ],
    });
    const mkPlan = (n3d: number): BeatPlan => ({
      contract: "engine_v1",
      job_id: job.job_id,
      style_pack: pack.id,
      pack_version: pack.version,
      canvas: job.canvas,
      beats: [
        { id: 1, from: 0, to: 3, words: "Coffee globe", layout: "shorts-top", headline: { text: "Coffee globe" }, parts: [{ part: n3d >= 1 ? "scene-3d" : "stat", props: n3d >= 1 ? { preset: "globe-arcs", at: 0.1 } : { value: "1", label: "globe" } }], transition_in: "cut", sfx: [], images: [], notes: [] },
        { id: 2, from: 3, to: 6, words: "phone teardown", layout: "shorts-top", headline: { text: "phone teardown" }, parts: [{ part: n3d >= 2 ? "scene-3d" : "stat", props: n3d >= 2 ? { preset: "exploded-view", at: 0.1 } : { value: "2", label: "phone" } }], transition_in: "slide-up", sfx: [], images: [], notes: [] },
        { id: 3, from: 6, to: 9, words: "city skyline", layout: "shorts-top", headline: { text: "city skyline" }, parts: [{ part: n3d >= 3 ? "scene-3d" : "icon-cards", props: n3d >= 3 ? { preset: "data-city", at: 0.1 } : { items: [{ icon: "Sparkles", at: 0.1 }] } }], transition_in: "slide-up", sfx: [], images: [], notes: ["last-beat"] },
      ],
    });
    expect(MAX_3D_BEATS).toBe(2);
    expect(critique(mkPlan(2), job, pack, reg).errors).toEqual([]);
    const tooMany = critique(mkPlan(3), job, pack, reg);
    expect(tooMany.ok).toBe(false);
    expect(tooMany.errors.some((e) => e.includes("3 3D beats"))).toBe(true);
  });

  it("generates deterministic lip-sync visemes and reads PCM16 WAV envelopes without external installs", () => {
    const cues = visemesFromWords(
      [
        { w: "Mama", s: 0.1, e: 0.6 },
        { w: "video", s: 0.8, e: 1.4 },
      ],
      2.0,
    );
    expect(cues.length).toBeGreaterThan(4);
    expect(visemeAtFrame(cues, 0, 30)).toBe("X");
    expect(visemeAtFrame(cues, 4, 30)).toBe("A"); // 'M' closed mouth
    expect(visemeAtFrame(cues, 25, 30)).toBe("F"); // 'v' lip-teeth
    expect(detectRhubarb({ MS_RHUBARB_BIN: "/nonexistent/rhubarb" }).mode).toBe("deterministic-phoneme");

    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ms-wav-"));
    const wav = path.join(dir, "test.wav");
    writeTestWav(wav, 0.5, 8000);
    const env = wavAmplitudeEnvelope(wav, 30);
    expect(env.length).toBe(15);
    expect(Math.max(...env)).toBeCloseTo(1, 2);
  });

  it("enforces stock catalog, mascot consistency, own-photo consent, plan entitlements (1/1/3), and full revocation deletion (RF-F028..F031, RP-P73)", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "ms-pres-"));
    expect(STOCK_PRESENTERS.filter((p) => p.kind === "stock-human").length).toBe(4);
    expect(STOCK_PRESENTERS.filter((p) => p.kind === "mascot").length).toBe(3);
    expect(PLAN_PRESENTER_LIMITS).toEqual({ trial: 1, solo: 1, pro: 3 });

    const photo1 = path.join(root, "owner1.png");
    const derived1 = path.join(root, "owner1_cutout.png");
    const photo2 = path.join(root, "owner2.png");
    fs.writeFileSync(photo1, "png-src-1");
    fs.writeFileSync(derived1, "png-derived-1");
    fs.writeFileSync(photo2, "png-src-2");

    // Refuses without explicit rights confirmation
    expect(() =>
      registerOwnPhotoPresenter(root, "acme", {
        id: "owner-alex",
        name: "Alex",
        ownerName: "Alex Rivera",
        rightsConfirmed: false,
        sourcePhotoPath: photo1,
        plan: "solo",
      }),
    ).toThrow(/confirm rights/i);

    // Solo plan allows 1 custom presenter
    const reg1 = registerOwnPhotoPresenter(root, "acme", {
      id: "owner-alex",
      name: "Alex",
      ownerName: "Alex Rivera",
      rightsConfirmed: true,
      sourcePhotoPath: photo1,
      derivedAssetPaths: [derived1],
      plan: "solo",
    });
    expect(reg1.consent.rightsConfirmed).toBe(true);
    expect(resolveEligiblePresenter(root, "acme", "owner-alex").id).toBe("owner-alex");
    expect(listPresenters(root, "acme", "solo").customUsed).toBe(1);

    // Solo plan blocks 2nd custom presenter (RF-F031)
    expect(() =>
      registerOwnPhotoPresenter(root, "acme", {
        id: "owner-sam",
        name: "Sam",
        ownerName: "Sam Lee",
        rightsConfirmed: true,
        sourcePhotoPath: photo2,
        plan: "solo",
      }),
    ).toThrow(/limit reached for solo plan \(1\/1\)/i);

    // Pro plan allows up to 3 custom presenters
    registerOwnPhotoPresenter(root, "acme", {
      id: "owner-sam",
      name: "Sam",
      ownerName: "Sam Lee",
      rightsConfirmed: true,
      sourcePhotoPath: photo2,
      plan: "pro",
    });
    expect(listPresenters(root, "acme", "pro").customUsed).toBe(2);

    // Revocation deletes BOTH source photo and derived assets and blocks future use (RF-F030, RP-P73)
    const rev = revokeAndDeletePresenter(root, "acme", "owner-alex");
    expect(rev.deletedFiles).toEqual([photo1, derived1]);
    expect(fs.existsSync(photo1)).toBe(false);
    expect(fs.existsSync(derived1)).toBe(false);
    expect(() => resolveEligiblePresenter(root, "acme", "owner-alex")).toThrow(/consent was revoked/i);
  });

  it("evaluates commercial open-weights talking-photo engines and tests HeyGen adapter idempotency against a mock server (RP-P11)", async () => {
    expect(OPEN_TALKING_PHOTO_EVALUATION.some((c) => c.commercialAllowed && c.name === "MuseTalk")).toBe(true);
    expect(OPEN_TALKING_PHOTO_EVALUATION.some((c) => !c.commercialAllowed)).toBe(true);
    const cap = evaluateOpenTalkingPhoto();
    expect(cap.recommendedCommercialModel).toContain("MuseTalk");

    const stateDir = fs.mkdtempSync(path.join(os.tmpdir(), "ms-heygen-"));
    // No key -> pending_client_key without network call
    const noKey = new HeyGenAdapter({ stateDir });
    const pending = await noKey.renderOrReconcile({ jobKey: "j0", avatarId: "av1", audioUrl: "https://example.invalid/a.wav", consentConfirmed: true });
    expect(pending.status).toBe("pending_client_key");

    // Local mock HeyGen server: tracks POST count vs GET status checks
    let postCount = 0;
    let getCount = 0;
    const server = http.createServer((req, res) => {
      res.setHeader("Content-Type", "application/json");
      if (req.method === "POST" && req.url === "/v2/video/generate") {
        postCount++;
        res.end(JSON.stringify({ data: { video_id: "op_mock_991" } }));
        return;
      }
      if (req.method === "GET" && req.url?.startsWith("/v1/video_status.get")) {
        getCount++;
        res.end(JSON.stringify({ data: { status: "completed", video_url: "https://mock.local/op_mock_991.mp4" } }));
        return;
      }
      res.statusCode = 404;
      res.end("{}");
    });
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
    const port = (server.address() as { port: number }).port;

    try {
      const adapter = new HeyGenAdapter({ apiKey: "mock-secret-key-never-logged", baseUrl: `http://127.0.0.1:${port}`, stateDir });
      // Refuses without consent
      await expect(
        adapter.renderOrReconcile({ jobKey: "j1", avatarId: "av1", audioUrl: "https://mock.local/a.wav", consentConfirmed: false }),
      ).rejects.toThrow(/consent/i);

      // First call submits once
      const first = await adapter.renderOrReconcile({ jobKey: "j1", avatarId: "av1", audioUrl: "https://mock.local/a.wav", consentConfirmed: true });
      expect(first.operationId).toBe("op_mock_991");
      expect(first.reusedOperation).toBe(false);
      expect(postCount).toBe(1);

      // Retry after timeout reconciles existing operation ID without duplicate POST charge!
      const retry = await adapter.renderOrReconcile({ jobKey: "j1", avatarId: "av1", audioUrl: "https://mock.local/a.wav", consentConfirmed: true });
      expect(retry.operationId).toBe("op_mock_991");
      expect(retry.reusedOperation).toBe(true);
      expect(retry.status).toBe("completed");
      expect(retry.videoUrl).toBe("https://mock.local/op_mock_991.mp4");
      expect(postCount).toBe(1);
      expect(getCount).toBe(1);
    } finally {
      server.close();
    }
  });
});
