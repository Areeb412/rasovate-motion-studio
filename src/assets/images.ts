// Codex image provider (rule 5), same rules and invocation as the engine's media/imagegen.py:
// on by default (client setting image_gen), capped per reel, cached by prompt hash, a sidecar per image,
// no real people / public figures / logos / text (OCR reject), and every pack still renders with images off.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import type { BeatPlan, Job } from "../../contracts/engine_v1/schema";
import type { Pack } from "../packs/types";
import type { AssetsStep, RunContext } from "../jobs/runner";
import { runCodex } from "../build/codex";
import { sha } from "../jobs/util";

export const RULES =
  "Original illustration. Absolutely no text, letters, numbers, captions, signs, logos, watermarks or trademarks. " +
  "No real people, no public figures, no recognisable faces, no celebrities; no copies of any existing artwork, character or brand. " +
  "Plain uncluttered background.";

/** Remove proper nouns (capitalised words mid-sentence) and brand/glossary names from a prompt. */
export function scrub(prompt: string, names: string[] = []): string {
  let out = prompt;
  for (const n of names.filter(Boolean)) out = out.replace(new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), "");
  out = out.replace(/(?<=[a-z,;:] )[A-Z][a-zA-Z]+/g, "");
  return out.replace(/\s{2,}/g, " ").trim();
}

export const fullPrompt = (prompt: string, style = "") => `${prompt.trim()}. ${style ? style.trim() + ". " : ""}${RULES}`;

export type ImageRecord = { file: string; generator: string; prompt: string; date: string; licence: "generated"; prompt_hash: string; cache_hit: boolean; ocr_text: string; ocr: "ok" | "unavailable" };

/** OCR read-back through the cut-out venv if an OCR package is installed there (see engine_requests / install note). */
export function ocrText(py: string, png: string): { text: string; available: boolean } {
  if (!fs.existsSync(py)) return { text: "", available: false };
  const code = "import sys\ntry:\n from rapidocr_onnxruntime import RapidOCR\nexcept Exception:\n print('__NO_OCR__'); sys.exit(0)\nr,_=RapidOCR()(sys.argv[1])\nprint(' '.join(x[1] for x in (r or [])))";
  const r = spawnSync(py, ["-I", "-c", code, png], { encoding: "utf8", timeout: 120_000 });
  const out = (r.stdout ?? "").trim();
  if (out === "__NO_OCR__" || r.status !== 0) return { text: "", available: false };
  return { text: out, available: true };
}

export type GenerateOptions = { root: string; ctx: RunContext; job: Job; pack: Pack; cap: number };

export class ImageGenSkipped extends Error {}

export async function generateImage(prompt: string, o: GenerateOptions): Promise<ImageRecord> {
  const names = [o.job.brand_kit.brand_name ?? "", ...o.job.brand_kit.glossary.map((g) => g.term)];
  const clean = fullPrompt(scrub(prompt, names), o.pack.imageStyle ?? "");
  const h = sha(`codex_cli|1024x1536|${clean}`).slice(0, 20);
  const genDir = path.join(o.root, "public", "gen");
  const dest = path.join(genDir, `${h}.png`);
  const sidecar = `${dest}.json`;
  if (fs.existsSync(dest) && fs.existsSync(sidecar)) return { ...(JSON.parse(fs.readFileSync(sidecar, "utf8")) as ImageRecord), cache_hit: true };
  if (!o.ctx.ledger.allow("image_call", o.job.job_id, o.cap)) throw new ImageGenSkipped(`per-reel image cap reached (${o.cap})`);
  const instr = `$imagegen Create exactly one image with the built-in image generation tool (never a CLI script or an API key). Save it as out.png in the current working directory. Image: ${clean}`;
  const res = await runCodex({ prompt: instr, expect: ["out.png"], enable: ["image_generation"], jobId: o.job.job_id, purpose: "imagegen", timeoutMs: 600_000 }, o.ctx.ledger);
  o.ctx.ledger.record({ key: `image:${h}`, kind: "image_call", job_id: o.job.job_id, meta: { prompt_hash: h } });
  const ocr = ocrText(path.join(o.root, ".venv-cutout/bin/python"), res.files["out.png"]);
  if (ocr.available && ocr.text.replace(/\W/g, "").length >= 3) throw new ImageGenSkipped(`generated image contains text ("${ocr.text.slice(0, 40)}"), rejected`);
  fs.mkdirSync(genDir, { recursive: true });
  fs.copyFileSync(res.files["out.png"], dest);
  const rec: ImageRecord = { file: `gen/${h}.png`, generator: "codex:codex_cli", prompt: clean, date: new Date().toISOString(), licence: "generated", prompt_hash: h, cache_hit: false, ocr_text: ocr.text, ocr: ocr.available ? "ok" : "unavailable" };
  fs.writeFileSync(sidecar, JSON.stringify(rec, null, 1));
  return rec;
}

/** Assets stage: resolve hero-image prompts into files; fall back to the icon version when off, capped or rejected. */
export const imageAssets: AssetsStep = async (plan, job, pack, ctx) => {
  const cap = job.brand_kit.image_gen_cap ?? 6;
  const fallbacks: string[] = [];
  let images = 0;
  const beats = [];
  for (const b of plan.beats) {
    const parts = [];
    for (const p of b.parts) {
      if (p.part !== "hero-image") {
        parts.push(p);
        continue;
      }
      const prompt = String(p.props.prompt ?? "");
      const fallback = { part: "icon-cards", props: { items: [{ icon: String(p.props.icon ?? "Sparkles"), at: Number(p.props.at ?? 0) }], variant: "badge" } };
      if (!job.image_gen || job.brand_kit.image_gen === false) {
        fallbacks.push(`beat ${b.id}: image_gen off -> icon`);
        parts.push(fallback);
        continue;
      }
      try {
        const rec = await generateImage(prompt, { root: ctx.root, ctx, job, pack, cap });
        if (!rec.cache_hit) images++;
        parts.push({ part: "hero-image", props: { ...p.props, src: rec.file } });
        b.images = [...b.images, rec.file];
      } catch (e) {
        fallbacks.push(`beat ${b.id}: ${(e as Error).message} -> icon`);
        parts.push(fallback);
      }
    }
    beats.push({ ...b, parts });
  }
  return { plan: { ...plan, beats } as BeatPlan, images, fallbacks };
};
