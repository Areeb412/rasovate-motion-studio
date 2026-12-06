// QUICK render check (Areeb's speed rule, end of each item): every pack x one 5 s beat through the full job path
// (plan, critic, render, QA) + every part x a 5 s preview with the QA probe. Run under `taskset -c 0,1`.
// Usage: tsx scripts/quick_render.ts [--only-failed]   (re-renders only what failed last time)
import fs from "node:fs";
import path from "node:path";
import { Job } from "../contracts/engine_v1/schema";
import jobFixture from "../contracts/engine_v1/fixtures/job_30s.json";
import { listPacks } from "../src/packs/load";
import { runJob } from "../src/jobs/runner";
import { RemotionRenderer } from "../src/render/remotion";
import { QA_TAG, type ProbeFrame } from "../src/remotion/reel/frames";
import { writeJson, readJson } from "../src/jobs/util";

const OUT = path.resolve("out/quick");
const STATE = path.join(OUT, "last.json");
fs.mkdirSync(OUT, { recursive: true });
const onlyFailed = process.argv.includes("--only-failed");
const prev: Record<string, { ok: boolean }> = onlyFailed && fs.existsSync(STATE) ? readJson(STATE) : {};
const want = (k: string) => !onlyFailed || !prev[k] || !prev[k].ok;
const results: Record<string, { ok: boolean; s: number; detail?: string }> = { ...prev } as never;

const base = Job.parse(jobFixture);
const words5 = base.word_times.filter((w) => w.e <= 5.0);
const PART_PROPS: Record<string, Record<string, unknown>> = {
  "icon-cards": { items: [{ icon: "Search", at: 0.3 }, { icon: "PenLine", at: 1.2 }, { icon: "Send", at: 2.1 }] },
  stat: { value: "five", label: "posts", at: 0.4 },
  steps: { chip: "Next", label: "script", icon: "PenLine", at: 0.3 },
  checklist: { items: [{ label: "reel", at: 0.3 }, { label: "carousel", at: 1.1 }, { label: "post", at: 1.9 }] },
  phone: { at: 0.2 },
  flow: { nodes: [{ label: "research", at: 0.3 }, { label: "script", at: 1.2 }, { label: "edit", at: 2.1 }] },
  "hero-image": { at: 0.3 },
};

async function main() {
  for (const pack of listPacks()) {
    const key = `pack:${pack.id}`;
    if (!want(key)) continue;
    const t0 = Date.now();
    try {
      const job = { ...base, job_id: `quick_${pack.id}`, client_id: "quick", style_pack: pack.id, word_times: words5, script: words5.map((w) => w.w).join(" "), duration_s: 5.0, script_approved: true, image_gen: false };
      const res = await runJob(job, { jobsDir: path.join(OUT, "jobs") });
      const qa = readJson<{ checks: { name: string; pass: boolean; beat?: number }[] }>(path.join(OUT, "jobs", "quick", job.job_id, "qa.json"));
      const bad = qa.checks.filter((c) => !c.pass).map((c) => `${c.name}${c.beat ? `#${c.beat}` : ""}`);
      results[key] = { ok: res.status === "done", s: (Date.now() - t0) / 1000, detail: bad.join(", ") || undefined };
    } catch (e) {
      results[key] = { ok: false, s: (Date.now() - t0) / 1000, detail: String((e as Error).message).slice(0, 300) };
    }
    console.log(key, JSON.stringify(results[key]));
  }
  const r = new RemotionRenderer();
  try {
    for (const pack of listPacks()) {
      for (const part of pack.parts) {
        const key = `part:${pack.id}/${part}`;
        if (!want(key)) continue;
        const t0 = Date.now();
        const probes: ProbeFrame[] = [];
        const box = { x: 64, y: 560, w: 856, h: 720 };
        try {
          await r.renderVideo({
            compositionId: "PartPreview",
            inputProps: { part, props: PART_PROPS[part] ?? {}, pack, box, seconds: 5 },
            outFile: path.join(OUT, `${pack.id}__${part}.mp4`),
            onLog: (t) => {
              const at = t.indexOf(QA_TAG);
              if (at >= 0) probes.push(JSON.parse(t.slice(at + QA_TAG.length)));
            },
          });
          const issues = new Set<string>();
          for (const fr of probes)
            for (const t of fr.texts.filter((x) => x.opacity > 0.05 && x.w > 0)) {
              if (t.x < box.x - 2 || t.y < box.y - 2 || t.x + t.w > box.x + box.w + 2 || t.y + t.h > box.y + box.h + 2) issues.add(`"${t.text}" leaves box`);
              if (t.fontPx < pack.tokens.type.minText) issues.add(`"${t.text}" ${t.fontPx}px`);
            }
          results[key] = { ok: issues.size === 0 && probes.length >= 150, s: (Date.now() - t0) / 1000, detail: [...issues].slice(0, 4).join("; ") || (probes.length < 150 ? `${probes.length} probe frames` : undefined) };
        } catch (e) {
          results[key] = { ok: false, s: (Date.now() - t0) / 1000, detail: String((e as Error).message).slice(0, 300) };
        }
        console.log(key, JSON.stringify(results[key]));
      }
    }
  } finally {
    await r.close();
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
