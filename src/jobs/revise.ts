// motion_revise_beat + undo: every revision is a new plan version in history/; undo restores the previous version.
// The runner re-renders with the given plan; unchanged beats are cache hits, so a note costs one beat's render.
import fs from "node:fs";
import path from "node:path";
import { BeatPlan, Job } from "../../contracts/engine_v1/schema";
import { loadPack } from "../packs/load";
import { applyNote } from "../plan/notes";
import { critique } from "../plan/critic";
import { partNamesNode } from "../build/registry_node";
import { readJson, writeJson } from "./util";

export type HistoryEntry = { v: number; ts: string; beat: number | null; note: string; applied: string[]; file: string; undo_of?: number };

const histFile = (dir: string) => path.join(dir, "history", "history.json");
export const readHistory = (dir: string): HistoryEntry[] => (fs.existsSync(histFile(dir)) ? readJson<HistoryEntry[]>(histFile(dir)) : []);

function snapshot(dir: string, plan: BeatPlan, entry: Omit<HistoryEntry, "v" | "file" | "ts">): HistoryEntry {
  const h = readHistory(dir);
  if (!h.length && fs.existsSync(path.join(dir, "plan.json"))) {
    // version 0 = the plan the job was first rendered with
    const f0 = path.join(dir, "history", "plan_v0.json");
    writeJson(f0, readJson(path.join(dir, "plan.json")));
    h.push({ v: 0, ts: new Date().toISOString(), beat: null, note: "original", applied: [], file: "plan_v0.json" });
  }
  const v = h.length ? h[h.length - 1].v + 1 : 0;
  const file = `plan_v${v}.json`;
  writeJson(path.join(dir, "history", file), plan);
  const e: HistoryEntry = { v, ts: new Date().toISOString(), file, ...entry };
  h.push(e);
  writeJson(histFile(dir), h);
  writeJson(path.join(dir, "plan.override.json"), plan);
  return e;
}

export type ReviseOutcome = { version: number; applied: string[]; needsCodex: boolean; critic: { ok: boolean; errors: string[]; warnings: string[] } };

export function reviseBeat(root: string, dir: string, beatId: number, note: string): ReviseOutcome {
  const job = Job.parse(readJson(path.join(dir, "job.request.json")));
  const pack = loadPack(job.style_pack, root);
  const current = BeatPlan.parse(readJson(path.join(dir, fs.existsSync(path.join(dir, "plan.override.json")) ? "plan.override.json" : "plan.json")));
  const r = applyNote(current, beatId, note, job, pack);
  const next = BeatPlan.parse({ ...current, beats: current.beats.map((b) => (b.id === beatId ? r.beat : b)) });
  const c = critique(next, job, pack, new Set([...pack.parts, ...partNamesNode(root)]));
  if (!c.ok) return { version: -1, applied: r.applied, needsCodex: r.needsCodex, critic: c };
  const e = snapshot(dir, next, { beat: beatId, note, applied: r.applied });
  return { version: e.v, applied: r.applied, needsCodex: r.needsCodex, critic: c };
}

/** Undo the latest revision: the previous version becomes current again (and is recorded as a new version). */
export function undo(dir: string): { version: number; restored: number } {
  const h = readHistory(dir);
  if (h.length < 2) throw new Error("nothing to undo");
  const last = h[h.length - 1];
  const prevOf = last.undo_of;
  const target = prevOf !== undefined ? h.find((x) => x.v === prevOf - 1) ?? h[0] : h[h.length - 2];
  const plan = BeatPlan.parse(readJson(path.join(dir, "history", target.file)));
  const e = snapshot(dir, plan, { beat: last.beat, note: `undo v${last.v}`, applied: [`restore v${target.v}`], undo_of: last.v });
  return { version: e.v, restored: target.v };
}
