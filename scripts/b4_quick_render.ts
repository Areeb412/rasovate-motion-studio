// B4 quick render check (Areeb's speed rule): every Shorts format x one 5 s reel through the full job path
// (compileShortsJob -> critic -> render -> DOM QA + media QA). Run under `taskset -c 0,1`.
// Usage: tsx scripts/b4_quick_render.ts [--only-failed]
import fs from "node:fs";
import path from "node:path";
import shortsFixtures from "../tests/fixtures/shorts_specs.json";
import { SHORTS_PACK_MAP, compileShortsJob, type ShortsFormat } from "../src/formats/shorts";
import { runJob } from "../src/jobs/runner";
import { readJson, writeJson } from "../src/jobs/util";

const ALL_FORMATS = Object.keys(SHORTS_PACK_MAP) as ShortsFormat[];
const OUT = path.resolve("out/quick_b4");
const STATE = path.join(OUT, "last.json");
fs.mkdirSync(OUT, { recursive: true });
const onlyFailed = process.argv.includes("--only-failed");
const prev: Record<string, { ok: boolean; s: number; detail?: string }> = onlyFailed && fs.existsSync(STATE) ? readJson(STATE) : {};
const want = (k: string) => !onlyFailed || !prev[k] || !prev[k].ok;
const results: Record<string, { ok: boolean; s: number; detail?: string }> = { ...prev };

async function main() {
  for (const fmt of ALL_FORMATS) {
    const key = `shorts:${fmt}`;
    if (!want(key)) continue;
    const t0 = Date.now();
    try {
      const compiled = compileShortsJob((shortsFixtures as Record<string, unknown>)[fmt], {
        jobId: `quick_b4_${fmt.replace(/-/g, "_")}`,
        clientId: "quick_b4",
        durationSec: 5.0,
      });
      const res = await runJob(compiled.job, { jobsDir: path.join(OUT, "jobs"), plan: compiled.plan });
      const qa = readJson<{ checks: { name: string; pass: boolean; beat?: number; detail?: string }[] }>(
        path.join(OUT, "jobs", "quick_b4", compiled.job.job_id, "qa.json"),
      );
      const bad = qa.checks.filter((c) => !c.pass).map((c) => `${c.name}${c.beat ? `#${c.beat}` : ""}${c.detail ? `(${c.detail})` : ""}`);
      results[key] = { ok: res.status === "done" && bad.length === 0, s: +((Date.now() - t0) / 1000).toFixed(2), detail: bad.join("; ") || undefined };
    } catch (e) {
      results[key] = { ok: false, s: +((Date.now() - t0) / 1000).toFixed(2), detail: String((e as Error).message).slice(0, 300) };
    }
    console.log(key, JSON.stringify(results[key]));
  }
  writeJson(STATE, results);
  const failed = Object.entries(results).filter(([, v]) => !v.ok);
  console.log(JSON.stringify({ total: Object.keys(results).length, failed: failed.map(([k, v]) => `${k}: ${v.detail}`) }, null, 1));
  process.exit(failed.length ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
