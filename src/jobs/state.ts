// Per-stage checkpoints with resume (Ripping RP-P19 class). A stage is skipped on resume when it finished
// with the same input hash; any input change re-runs it and every later stage.
import fs from "node:fs";
import path from "node:path";
import { readJson, writeJson } from "./util";

export const STAGES = ["validate", "plan", "parts", "assets", "render", "join", "qa", "stills", "outputs"] as const;
export type Stage = (typeof STAGES)[number];
export type StageRecord = { status: "running" | "done" | "failed"; inputHash: string; ts: string; ms?: number; error?: string; info?: Record<string, unknown> };
export type JobState = { job_id: string; status: "queued" | "running" | "done" | "failed" | "cancelled" | "needs_review"; stage?: Stage; stages: Partial<Record<Stage, StageRecord>>; updated: string };

export class Checkpoints {
  readonly file: string;
  state: JobState;
  constructor(dir: string, jobId: string) {
    this.file = path.join(dir, "state.json");
    this.state = fs.existsSync(this.file) ? readJson<JobState>(this.file) : { job_id: jobId, status: "queued", stages: {}, updated: new Date().toISOString() };
  }
  private save() {
    this.state.updated = new Date().toISOString();
    writeJson(this.file, this.state);
  }
  isDone(stage: Stage, inputHash: string): boolean {
    const r = this.state.stages[stage];
    return r?.status === "done" && r.inputHash === inputHash;
  }
  async run<T>(stage: Stage, inputHash: string, fn: () => Promise<T>, load: () => T): Promise<T> {
    if (this.state.status === "cancelled") throw new Error("job cancelled");
    if (this.isDone(stage, inputHash)) return load();
    // an upstream change invalidates everything after it
    const idx = STAGES.indexOf(stage);
    for (const s of STAGES.slice(idx + 1)) delete this.state.stages[s];
    this.state.status = "running";
    this.state.stage = stage;
    this.state.stages[stage] = { status: "running", inputHash, ts: new Date().toISOString() };
    this.save();
    const t0 = Date.now();
    try {
      const out = await fn();
      this.state.stages[stage] = { status: "done", inputHash, ts: new Date().toISOString(), ms: Date.now() - t0 };
      this.save();
      return out;
    } catch (err) {
      this.state.stages[stage] = { status: "failed", inputHash, ts: new Date().toISOString(), ms: Date.now() - t0, error: String((err as Error)?.message ?? err) };
      this.state.status = "failed";
      this.save();
      throw err;
    }
  }
  info(stage: Stage, info: Record<string, unknown>) {
    const r = this.state.stages[stage];
    if (r) r.info = { ...(r.info ?? {}), ...info };
    this.save();
  }
  finish(status: JobState["status"]) {
    this.state.status = status;
    this.state.stage = undefined;
    this.save();
  }
  cancel() {
    this.state.status = "cancelled";
    this.save();
  }
}
