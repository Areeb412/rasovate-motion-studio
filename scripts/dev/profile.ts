// Per-frame cost profile (dev helper): renders a frame range of each composition and prints ms/frame.
// Usage: tsx scripts/dev/profile.ts <entry> <comp[,comp...]> <from> <to> <concurrency> [scale]
import fs from "node:fs";
import { RemotionRenderer } from "../../src/render/remotion";

const [entry, comps, from, to, conc, scale] = process.argv.slice(2);
const r = new RemotionRenderer({ entryPoint: entry, timeoutMs: 120000 });
await r.prepare();
for (const id of comps.split(",")) {
  const v = await r.renderVideo({
    compositionId: id,
    outFile: `out/prof/${id}.mp4`,
    frameRange: [Number(from), Number(to)],
    concurrency: Number(conc),
    scale: Number(scale ?? 1),
  });
  const line = JSON.stringify({ label: process.env.PROF_LABEL ?? "", comp: id, frames: v.frames, ms: v.ms, ms_per_frame: Math.round(v.ms / v.frames), concurrency: Number(conc), scale: Number(scale ?? 1) });
  fs.appendFileSync("out/prof/results.jsonl", line + "\n");
  console.log(line);
}
await r.close();
process.exit(0);
