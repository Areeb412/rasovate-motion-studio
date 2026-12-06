// Idempotent usage ledger (Ripping RP-P20/P21 class): every Codex run and image call is recorded once per key,
// so a resumed job never repeats a paid/limited call. Caps are checked before a call (preflight).
import fs from "node:fs";
import path from "node:path";

export type UsageKind = "codex_run" | "image_call";
export type UsageEntry = { key: string; kind: UsageKind; job_id: string; ts: string; meta?: Record<string, unknown>; result?: unknown };

export class UsageLedger {
  private entries = new Map<string, UsageEntry>();
  constructor(private readonly file: string) {
    if (fs.existsSync(file)) {
      for (const line of fs.readFileSync(file, "utf8").split("\n")) {
        if (!line.trim()) continue;
        const e = JSON.parse(line) as UsageEntry;
        this.entries.set(e.key, e);
      }
    }
  }
  has(key: string): boolean {
    return this.entries.has(key);
  }
  get(key: string): UsageEntry | undefined {
    return this.entries.get(key);
  }
  /** Records once; a second record with the same key returns the first entry and does not count again. */
  record(e: Omit<UsageEntry, "ts"> & { ts?: string }): UsageEntry {
    const existing = this.entries.get(e.key);
    if (existing) return existing;
    const full: UsageEntry = { ...e, ts: e.ts ?? new Date().toISOString() };
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    fs.appendFileSync(this.file, JSON.stringify(full) + "\n");
    this.entries.set(full.key, full);
    return full;
  }
  count(kind: UsageKind, jobId?: string): number {
    let n = 0;
    for (const e of this.entries.values()) if (e.kind === kind && (!jobId || e.job_id === jobId)) n++;
    return n;
  }
  /** Preflight: may we make one more call of this kind for this job under the cap? */
  allow(kind: UsageKind, jobId: string, cap: number): boolean {
    return this.count(kind, jobId) < cap;
  }
}
