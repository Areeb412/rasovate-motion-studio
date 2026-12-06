// BullMQ queue against a private redis-server (user process, temp port, no persistence); stub handler, no renders.
import { describe, expect, it, beforeAll, afterAll } from "vitest";
import { spawn, type ChildProcess, spawnSync } from "node:child_process";
import { BullQueue, type QueueItem } from "../../src/jobs/queue";

const PORT = 6391 + (process.pid % 200);
let redis: ChildProcess | null = null;
const haveRedis = spawnSync("bash", ["-c", "command -v redis-server"]).status === 0;

beforeAll(async () => {
  if (!haveRedis) return;
  redis = spawn("redis-server", ["--port", String(PORT), "--save", "", "--appendonly", "no", "--bind", "127.0.0.1"], { stdio: "ignore" });
  await new Promise((r) => setTimeout(r, 600));
});
afterAll(() => {
  redis?.kill("SIGTERM");
});

describe.skipIf(!haveRedis)("BullMQ queue", () => {
  it("processes one job at a time and can cancel a waiting job", async () => {
    const q = new BullQueue(`redis://127.0.0.1:${PORT}`, `ms-test-${process.pid}`, 1);
    const seen: string[] = [];
    let running = 0;
    let maxRunning = 0;
    q.start(async (item: QueueItem) => {
      running++;
      maxRunning = Math.max(maxRunning, running);
      await new Promise((r) => setTimeout(r, 150));
      seen.push(item.job_id);
      running--;
      return { ok: true };
    });
    await q.add({ kind: "render", job_id: "a1", client_id: "c", payload: null });
    await q.add({ kind: "render", job_id: "a2", client_id: "c", payload: null });
    await q.add({ kind: "render", job_id: "a3", client_id: "c", payload: null });
    const cancelled = await q.cancel("a3");
    await new Promise((r) => setTimeout(r, 1500));
    expect(seen).toEqual(["a1", "a2"]);
    expect(cancelled).toBe(true);
    expect(maxRunning).toBe(1);
    await q.close();
  }, 20_000);
});
