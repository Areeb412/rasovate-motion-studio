// Print the rule-based beat plan for a job fixture (dev helper). Usage: tsx scripts/dev/print_plan.ts [job.json] [pack.json]
import fs from "node:fs";
import { Job } from "../../contracts/engine_v1/schema";
import { Pack } from "../../src/packs/types";
import { planScenes } from "../../src/plan/scene";
import { critique } from "../../src/plan/critic";

const job = Job.parse(JSON.parse(fs.readFileSync(process.argv[2] ?? "contracts/engine_v1/fixtures/job_30s.json", "utf8")));
const pack = Pack.parse(JSON.parse(fs.readFileSync(process.argv[3] ?? "packs/core-flat/pack.json", "utf8")));
const plan = planScenes(job, pack);
for (const b of plan.beats) {
  console.log(`${b.id}\t${(b.to - b.from).toFixed(2)}s\t${b.layout}\t${b.transition_in}\t${b.parts.map((p) => p.part + JSON.stringify(p.props)).join(" ")}\t| ${b.words}  [hl: ${b.headline?.highlight ?? "-"}]`);
}
const c = critique(plan, job, pack, new Set(pack.parts));
console.log(JSON.stringify({ ok: c.ok, errors: c.errors, warnings: c.warnings }, null, 1));
