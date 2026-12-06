// CLI on the same domain layer: `tsx src/cli.ts <command> [...]`
//   serve                 REST API + queue worker (BullMQ/Redis)
//   mcp                   MCP server on stdio (queue worker runs in-process with an in-memory queue)
//   run <job.json>        run one job synchronously (no queue) and print the result manifest
//   status <job_id> | plan <job_id> | stills <job_id> | packs | parts [pack] | health
import fs from "node:fs";
import path from "node:path";
import { MotionService } from "./service";
import { BullQueue, MemoryQueue, type JobQueue } from "./jobs/queue";
import { runJob } from "./jobs/runner";

const root = process.cwd();
const jobsDir = process.env.MS_JOBS_DIR ?? path.join(root, "jobs");

async function main() {
  const [cmd, ...args] = process.argv.slice(2);
  const print = (v: unknown) => console.log(JSON.stringify(v, null, 1));
  const local = (q: JobQueue = new MemoryQueue()) => new MotionService({ root, jobsDir, queue: q });
  switch (cmd) {
    case "serve": {
      const { buildApi } = await import("./api/server");
      const q = new BullQueue();
      const svc = local(q);
      q.start((item) => svc.handle(item));
      const app = buildApi(svc);
      await app.listen({ host: process.env.MS_API_HOST ?? "127.0.0.1", port: Number(process.env.MS_API_PORT ?? 7420) });
      console.error(`motion studio API on ${process.env.MS_API_HOST ?? "127.0.0.1"}:${process.env.MS_API_PORT ?? 7420}`);
      return;
    }
    case "mcp": {
      const { runMcpStdio } = await import("./mcp/server");
      const q = new MemoryQueue();
      const svc = local(q);
      q.start((item) => svc.handle(item));
      await runMcpStdio(svc);
      return;
    }
    case "run": {
      const job = JSON.parse(fs.readFileSync(args[0], "utf8"));
      const t0 = Date.now();
      const res = await runJob(job, { root, jobsDir, onProgress: (m) => console.error(m) });
      print({ ...res, wall_s: +((Date.now() - t0) / 1000).toFixed(1) });
      process.exit(0);
    }
    case "status":
      return print(local().status(args[0]));
    case "plan":
      return print(local().plan(args[0]));
    case "stills":
      return print(local().stills(args[0]));
    case "packs":
      return print(local().packs());
    case "parts":
      return print(local().parts(args[0]));
    case "revise":
      return print(await local().revise(args[0], Number(args[1]), args.slice(2).join(" ")));
    case "undo":
      return print(await local().undo(args[0]));
    case "history":
      return print(local().history(args[0]));
    case "covers":
      return print(await local().covers(args[0]));
    case "repurpose":
      return print(await local().repurpose(args[0]));
    case "rules":
      return print(local().rules(args[0]));
    case "carousel":
      return print(await local().renderCarousel(JSON.parse(fs.readFileSync(args[0], "utf8"))));
    case "post":
      return print(await local().renderPost(JSON.parse(fs.readFileSync(args[0], "utf8"))));
    case "offer":
      return print(await local().renderOffer(JSON.parse(fs.readFileSync(args[0], "utf8"))));
    case "health":
      return print(local().health());
    default:
      console.error("usage: cli.ts serve|mcp|run <job.json>|status <id>|plan <id>|stills <id>|revise <id> <beat> <note>|undo <id>|history <id>|covers <id>|repurpose <id>|rules <client>|packs|parts [pack]|health");
      process.exit(2);
  }
}

main().catch((e) => {
  console.error(e?.message ?? e);
  process.exit(1);
});
