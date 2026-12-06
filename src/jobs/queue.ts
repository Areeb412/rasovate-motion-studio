// Job queue behind one interface: BullMQ on Redis in production (render concurrency 1 on KVM 2), in-memory for tests.
import { Queue, Worker, type Job as BullJob } from "bullmq";
import IORedis from "ioredis";

export type QueueItem = { kind: "render" | "stills" | "cutaway" | "revise" | "covers" | "carousel" | "post" | "offer"; job_id: string; client_id: string; payload: unknown };
export type Handler = (item: QueueItem) => Promise<unknown>;

export interface JobQueue {
  add(item: QueueItem): Promise<string>;
  cancel(jobId: string): Promise<boolean>;
  start(handler: Handler): void;
  close(): Promise<void>;
}

export class MemoryQueue implements JobQueue {
  private items: QueueItem[] = [];
  private handler: Handler | null = null;
  private busy = false;
  readonly done: { item: QueueItem; result?: unknown; error?: string }[] = [];
  async add(item: QueueItem): Promise<string> {
    this.items.push(item);
    void this.pump();
    return item.job_id;
  }
  async cancel(jobId: string): Promise<boolean> {
    const n = this.items.length;
    this.items = this.items.filter((i) => i.job_id !== jobId);
    return this.items.length !== n;
  }
  start(handler: Handler): void {
    this.handler = handler;
    void this.pump();
  }
  /** resolves when the queue is empty and idle (tests) */
  async drain(): Promise<void> {
    while (this.busy || this.items.length) await new Promise((r) => setTimeout(r, 10));
  }
  private async pump() {
    if (this.busy || !this.handler) return;
    const next = this.items.shift();
    if (!next) return;
    this.busy = true;
    try {
      this.done.push({ item: next, result: await this.handler(next) });
    } catch (e) {
      this.done.push({ item: next, error: String((e as Error).message ?? e) });
    } finally {
      this.busy = false;
      void this.pump();
    }
  }
  async close(): Promise<void> {
    this.items = [];
  }
}

export class BullQueue implements JobQueue {
  private q: Queue;
  private w: Worker | null = null;
  private conn: IORedis;
  constructor(redisUrl = process.env.MS_REDIS_URL ?? "redis://127.0.0.1:6379", private readonly name = "motion-studio", private readonly concurrency = Number(process.env.MS_RENDER_SLOTS ?? 1)) {
    this.conn = new IORedis(redisUrl, { maxRetriesPerRequest: null });
    this.q = new Queue(name, { connection: this.conn });
  }
  async add(item: QueueItem): Promise<string> {
    const suffix = item.kind === "revise" || item.kind === "covers" ? `:${Date.now().toString(36)}` : "";
    await this.q.add(item.kind, item, { jobId: `${item.kind}:${item.client_id}:${item.job_id}${suffix}`, removeOnComplete: 200, removeOnFail: 500, attempts: 1 });
    return item.job_id;
  }
  async cancel(jobId: string): Promise<boolean> {
    let removed = false;
    for (const j of await this.q.getJobs(["waiting", "delayed"])) {
      if ((j.data as QueueItem).job_id === jobId) {
        await j.remove();
        removed = true;
      }
    }
    return removed;
  }
  start(handler: Handler): void {
    this.w = new Worker(this.name, async (j: BullJob) => handler(j.data as QueueItem), { connection: this.conn, concurrency: this.concurrency });
  }
  async close(): Promise<void> {
    await this.w?.close();
    await this.q.close();
    this.conn.disconnect();
  }
}
