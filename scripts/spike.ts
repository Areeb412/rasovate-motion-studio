// B1 spike runner: renders spike compositions with @remotion/renderer and prints timings as JSON.
// Usage: tsx scripts/spike.ts --comp Spike15s --concurrency 2 --scale 1 --out out/spike [--stills 0,45,90,140] [--gl swangle]
import fs from "node:fs";
import path from "node:path";
import { RemotionRenderer } from "../src/render/remotion";

const arg = (k: string, d?: string) => {
  const i = process.argv.indexOf(`--${k}`);
  return i > 0 ? process.argv[i + 1] : d;
};

const comps = (arg("comp", "Spike15s") as string).split(",");
const concurrency = Number(arg("concurrency", "2"));
const scale = Number(arg("scale", "1"));
const out = arg("out", "out/spike") as string;
const stills = (arg("stills", "") as string).split(",").filter(Boolean).map(Number);
const gl = (arg("gl", "swangle") as "swangle" | "angle" | "egl" | "swiftshader");
const logLevel = (arg("log", "error") as "error" | "info" | "verbose");
const videoOff = arg("no-video", "0") === "1";
const profile = arg("profile", "final") as "final" | "draft";

async function main() {
  fs.mkdirSync(out, { recursive: true });
  const r = new RemotionRenderer({ gl, logLevel });
  const t0 = performance.now();
  await r.prepare();
  const prepMs = Math.round(performance.now() - t0);
  const results: Record<string, unknown>[] = [];
  for (const id of comps) {
    const row: Record<string, unknown> = { comp: id, concurrency, scale: profile === "draft" ? 0.5 : scale, gl, profile };
    if (!videoOff) {
      const v = await r.renderVideo({ compositionId: id, outFile: path.join(out, `${id}_c${concurrency}_${profile}.mp4`), concurrency, profile, scale: profile === "draft" ? undefined : scale });
      row.frames = v.frames;
      row.render_ms = v.ms;
      row.ms_per_frame = +(v.ms / v.frames).toFixed(1);
      row.out = v.outFile;
    }
    for (const f of stills) {
      const s = await r.renderStill({ compositionId: id, frame: f, outFile: path.join(out, `${id}_f${String(f).padStart(3, "0")}.png`), scale });
      (row.stills ??= [] as unknown[]) && (row.stills as unknown[]).push({ frame: f, ms: s.ms, out: s.outFile });
    }
    results.push(row);
    console.error(JSON.stringify(row));
  }
  await r.close();
  console.log(JSON.stringify({ prepare_ms: prepMs, results }, null, 1));
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
