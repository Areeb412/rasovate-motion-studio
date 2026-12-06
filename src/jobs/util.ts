// Small shared helpers: canonical hashing, atomic JSON writes, ffprobe.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

/** Canonical JSON (sorted keys) so the same input always gives the same hash. */
export function canonical(v: unknown): string {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(canonical).join(",") + "]";
  return "{" + Object.keys(v as object).sort().filter((k) => (v as Record<string, unknown>)[k] !== undefined).map((k) => JSON.stringify(k) + ":" + canonical((v as Record<string, unknown>)[k])).join(",") + "}";
}

export const sha = (v: unknown): string => crypto.createHash("sha256").update(typeof v === "string" ? v : canonical(v)).digest("hex");

export function writeJson(file: string, data: unknown): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 1) + "\n");
  fs.renameSync(tmp, file);
}

export const readJson = <T>(file: string): T => JSON.parse(fs.readFileSync(file, "utf8")) as T;

/** Hash of everything that changes how a frame looks: sources, packs, fonts list, lockfile. */
let codeHashCache: string | null = null;
export const resetCodeHash = () => {
  codeHashCache = null;
};
export function codeHash(root = process.cwd()): string {
  if (codeHashCache) return codeHashCache;
  const h = crypto.createHash("sha256");
  const walk = (dir: string) => {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(tsx?|json|css|ttf|png|svg)$/.test(e.name)) h.update(path.relative(root, p)).update(fs.readFileSync(p));
    }
  };
  for (const d of ["src/remotion", "src/plan", "src/packs", "packs", "public", "contracts/engine_v1/schema.ts"]) {
    const p = path.join(root, d);
    if (fs.existsSync(p) && fs.statSync(p).isFile()) h.update(fs.readFileSync(p));
    else walk(p);
  }
  if (fs.existsSync(path.join(root, "package-lock.json"))) h.update(fs.readFileSync(path.join(root, "package-lock.json")));
  codeHashCache = h.digest("hex").slice(0, 16);
  return codeHashCache;
}

export type Probe = { frames: number; w: number; h: number; fps: number; duration: number };
export function ffprobe(file: string): Probe {
  const out = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-count_frames", "-show_entries", "stream=nb_read_frames,width,height,r_frame_rate:format=duration", "-of", "json", file], { encoding: "utf8" });
  const j = JSON.parse(out);
  const st = j.streams[0];
  const [n, d] = String(st.r_frame_rate).split("/").map(Number);
  return { frames: Number(st.nb_read_frames), w: st.width, h: st.height, fps: n / (d || 1), duration: Number(j.format.duration) };
}
