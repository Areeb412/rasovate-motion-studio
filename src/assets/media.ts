// Named media per scene (ReelFactory RF-F038): a beat can use the client's own screenshots, photos and clips.
// Media are referenced by name; the engine library resolves names to files (engine_requests #7). Until then a
// client media folder (clients/<id>/media/<name>.<ext>) is used. Files are copied into public/media/<hash>.<ext>
// (the bundle serves public/), and photos can be cut out with rembg + BiRefNet (cached by content hash).
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import type { BeatPlan, Job } from "../../contracts/engine_v1/schema";

const IMG = new Set([".png", ".jpg", ".jpeg", ".webp"]);
const VID = new Set([".mp4", ".mov", ".webm"]);

export type MediaRef = { name: string; cutout?: boolean };
export type ResolvedMedia = { name: string; src: string; kind: "image" | "video"; cutout: boolean; sha: string };

export function findMedia(root: string, clientId: string, name: string): string | null {
  const dir = path.join(root, "clients", clientId, "media");
  if (!fs.existsSync(dir)) return null;
  const hit = fs.readdirSync(dir).find((f) => path.parse(f).name === name);
  return hit ? path.join(dir, hit) : null;
}

export function resolveMedia(root: string, job: Job, ref: MediaRef): ResolvedMedia {
  const file = findMedia(root, job.client_id, ref.name);
  if (!file) throw new Error(`media "${ref.name}" not found in the client library`);
  const ext = path.extname(file).toLowerCase();
  const kind = IMG.has(ext) ? "image" : VID.has(ext) ? "video" : null;
  if (!kind) throw new Error(`media "${ref.name}": unsupported type ${ext}`);
  const sha = crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex").slice(0, 20);
  const pub = path.join(root, "public", "media");
  fs.mkdirSync(pub, { recursive: true });
  if (kind === "image" && ref.cutout) {
    const out = path.join(pub, `${sha}.cut.png`);
    if (!fs.existsSync(out)) execFileSync(path.join(root, ".venv-cutout/bin/python"), ["-I", path.join(root, "scripts/cutout.py"), file, out], { env: { ...process.env, U2NET_HOME: path.join(root, "models/rembg") }, timeout: 600_000 });
    return { name: ref.name, src: `media/${sha}.cut.png`, kind, cutout: true, sha };
  }
  const out = path.join(pub, `${sha}${ext}`);
  if (!fs.existsSync(out)) fs.copyFileSync(file, out);
  return { name: ref.name, src: `media/${sha}${ext}`, kind, cutout: false, sha };
}

/** Assets-stage helper: every `media` part gets a resolved `src`; a missing file is an error (never silently skipped). */
export function resolvePlanMedia(root: string, plan: BeatPlan, job: Job): { plan: BeatPlan; used: ResolvedMedia[] } {
  const used: ResolvedMedia[] = [];
  const beats = plan.beats.map((b) => ({
    ...b,
    parts: b.parts.map((p) => {
      if (p.part !== "media") return p;
      const r = resolveMedia(root, job, { name: String(p.props.name), cutout: Boolean(p.props.cutout) });
      used.push(r);
      return { ...p, props: { ...p.props, src: r.src, kind: r.kind } };
    }),
  }));
  return { plan: { ...plan, beats }, used };
}
