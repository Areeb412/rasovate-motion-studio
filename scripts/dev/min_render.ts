// Minimal Remotion render check (dev helper). Usage: tsx scripts/dev/min_render.ts [gl] [entry] [comp]
import { RemotionRenderer } from "../../src/render/remotion";

const gl = (process.argv[2] ?? "swangle") as "swangle" | "angle" | "swiftshader";
const entry = process.argv[3] ?? "scripts/dev/min/index.tsx";
const comp = process.argv[4] ?? "Min";
const r = new RemotionRenderer({ gl, entryPoint: entry, logLevel: "verbose", timeoutMs: 90000 });
const t0 = performance.now();
await r.prepare();
console.log("prepare ms", Math.round(performance.now() - t0));
const s = await r.renderStill({ compositionId: comp, frame: 10, outFile: `out/dbg/min_${comp}_${gl}.png` });
console.log("still ms", s.ms);
await r.close();
