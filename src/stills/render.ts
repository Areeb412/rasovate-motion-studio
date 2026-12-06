// B6 (S9) Still Mode Renderer: renders Carousels (PNG + LinkedIn PDF + Contact Sheet + optional per-slide MP4),
// Static Single Posts (8 types), and Animated Offer / Black Friday Posts (7 types), with real Chromium DOM text QA on every slide.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { loadPack } from "../packs/load";
import { RemotionRenderer } from "../render/remotion";
import type { Renderer } from "../render/renderer";
import { QA_TAG, type ProbeFrame, type ProbeText } from "../remotion/reel/frames";
import { contrast } from "../qa/analyze";
import { writeJson } from "../jobs/util";
import {
  AnimatedOfferSpec,
  CarouselSpec,
  SinglePostSpec,
  STILL_SIZES,
  type AnimatedOfferSpecInput,
  type CarouselSpecInput,
  type SinglePostSpecInput,
} from "./schema";

export type StillQaCheck = { name: string; slide: number; pass: boolean; value?: number; detail?: string };
export type StillQaReport = { pass: boolean; checks: StillQaCheck[] };

const overlapArea = (a: ProbeText, b: ProbeText) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

/** Real DOM text QA for a single rendered still slide/post. */
export function analyzeStillProbe(probe: ProbeFrame | undefined, slideNum: number, w: number, h: number, minPx = 28): StillQaCheck[] {
  const checks: StillQaCheck[] = [];
  if (!probe) {
    checks.push({ name: "probe-coverage", slide: slideNum, pass: false, detail: "no QA probe logged" });
    return checks;
  }
  const shown = probe.texts.filter((t) => t.opacity > 0.05 && t.w > 0 && t.h > 0 && t.text.length > 0);
  checks.push({ name: "probe-coverage", slide: slideNum, pass: shown.length > 0, value: shown.length });

  let outFrame = 0,
    small = 0,
    overlaps = 0,
    lowContrast = 0;
  let worstContrast = Infinity;
  const details: Record<string, string> = {};

  for (const t of shown) {
    if (t.x < -2 || t.y < -2 || t.x + t.w > w + 2 || t.y + t.h > h + 2) {
      outFrame++;
      details.outFrame ??= `"${t.text.slice(0, 32)}" (${t.slot}) at ${t.x},${t.y} ${t.w}x${t.h}`;
    }
    if (t.fontPx + 0.5 < minPx) {
      small++;
      details.small ??= `"${t.text.slice(0, 32)}" (${t.slot}) ${t.fontPx}px < ${minPx}px`;
    }
    if (t.color && t.bg) {
      const cr = contrast(t.color, t.bg);
      if (cr !== null) {
        worstContrast = Math.min(worstContrast, cr);
        const need = t.fontPx >= 36 ? 3.0 : 4.5;
        if (cr < need) {
          lowContrast++;
          details.contrast ??= `"${t.text.slice(0, 32)}" (${t.slot}) ${cr.toFixed(2)} < ${need}`;
        }
      }
    }
  }

  for (let i = 0; i < shown.length; i++) {
    for (let j = i + 1; j < shown.length; j++) {
      if (overlapArea(shown[i], shown[j]) > 24) {
        overlaps++;
        details.overlap ??= `"${shown[i].slot}" x "${shown[j].slot}"`;
      }
    }
  }

  checks.push({ name: "text-inside-frame", slide: slideNum, pass: outFrame === 0, value: outFrame, detail: details.outFrame });
  checks.push({ name: "min-text-size", slide: slideNum, pass: small === 0, value: small, detail: details.small });
  checks.push({ name: "text-overlap", slide: slideNum, pass: overlaps === 0, value: overlaps, detail: details.overlap });
  checks.push({
    name: "contrast",
    slide: slideNum,
    pass: lowContrast === 0,
    value: Number.isFinite(worstContrast) ? +worstContrast.toFixed(2) : undefined,
    detail: details.contrast,
  });
  return checks;
}

function runStillPackTools(root: string, args: string[]): void {
  const py = path.join(root, ".venv-cutout/bin/python");
  const bin = fs.existsSync(py) ? py : "python3";
  const script = path.join(root, "scripts/dev/still_pack_tools.py");
  execFileSync(bin, [script, ...args], { stdio: "pipe" });
}

function captureProbe(logs: string[]): ProbeFrame | undefined {
  for (let i = logs.length - 1; i >= 0; i--) {
    const idx = logs[i].indexOf(QA_TAG);
    if (idx >= 0) {
      try {
        return JSON.parse(logs[i].slice(idx + QA_TAG.length)) as ProbeFrame;
      } catch {
        // ignore malformed log
      }
    }
  }
  return undefined;
}

export type CarouselRenderResult = {
  id: string;
  grammar: string;
  aspect: string;
  dir: string;
  slides: string[];
  pdf: string;
  contact_sheet: string;
  videos?: string[];
  qa: StillQaReport;
};

/** Render a full multi-slide carousel: PNGs + LinkedIn PDF + Contact Sheet + optional per-slide MP4 + DOM QA. */
export async function renderCarousel(
  specIn: CarouselSpecInput,
  opts: { root: string; outRoot: string; renderer?: Renderer } = { root: process.cwd(), outRoot: path.resolve("out/stills") },
): Promise<CarouselRenderResult> {
  const spec = CarouselSpec.parse(specIn);
  const pack = loadPack(spec.style_pack, opts.root);
  const size = STILL_SIZES[spec.aspect];
  const outDir = path.join(opts.outRoot, spec.client_id, spec.id);
  fs.mkdirSync(outDir, { recursive: true });

  const r = opts.renderer ?? new RemotionRenderer({ entryPoint: path.join(opts.root, "src/remotion/index.ts"), publicDir: path.join(opts.root, "public") });
  const slides: string[] = [];
  const videos: string[] = [];
  const allChecks: StillQaCheck[] = [];

  try {
    for (let i = 0; i < spec.slides.length; i++) {
      const slide = spec.slides[i];
      const pngPath = path.join(outDir, `slide_${String(i + 1).padStart(2, "0")}.png`);
      const logs: string[] = [];
      const inputProps = {
        kind: "carousel" as const,
        pack,
        slide,
        slideIndex: i,
        slideTotal: spec.slides.length,
        grammar: spec.grammar,
        brandHandle: spec.brand_handle,
        animated: false,
        qa: true,
        width: size.w,
        height: size.h,
        seconds: 3,
      };
      await r.renderStill({
        compositionId: "StillSlide",
        inputProps,
        frame: 0,
        outFile: pngPath,
        onLog: (line) => logs.push(line),
      });
      slides.push(pngPath);
      allChecks.push(...analyzeStillProbe(captureProbe(logs), i + 1, size.w, size.h));

      if (spec.animated) {
        const mp4Path = path.join(outDir, `slide_${String(i + 1).padStart(2, "0")}.mp4`);
        await r.renderVideo({
          compositionId: "StillSlide",
          inputProps: { ...inputProps, animated: true, qa: false },
          outFile: mp4Path,
          profile: "final",
        });
        videos.push(mp4Path);
      }
    }
  } finally {
    if (!opts.renderer) await r.close();
  }

  const pdfPath = path.join(outDir, "carousel.pdf");
  const contactPath = path.join(outDir, "contact_sheet.png");
  runStillPackTools(opts.root, ["--pdf", pdfPath, "--contact", contactPath, "--cols", "4", ...slides]);

  const qa: StillQaReport = { pass: allChecks.every((c) => c.pass), checks: allChecks };
  writeJson(path.join(outDir, "spec.json"), spec);
  writeJson(path.join(outDir, "qa.json"), qa);

  return {
    id: spec.id,
    grammar: spec.grammar,
    aspect: spec.aspect,
    dir: outDir,
    slides,
    pdf: pdfPath,
    contact_sheet: contactPath,
    videos: spec.animated ? videos : undefined,
    qa,
  };
}

export type SinglePostRenderResult = {
  id: string;
  type: string;
  aspect: string;
  dir: string;
  png: string;
  qa: StillQaReport;
};

/** Render a static single post (8 types) with real Chromium DOM text QA. */
export async function renderSinglePost(
  specIn: SinglePostSpecInput,
  opts: { root: string; outRoot: string; renderer?: Renderer } = { root: process.cwd(), outRoot: path.resolve("out/stills") },
): Promise<SinglePostRenderResult> {
  const spec = SinglePostSpec.parse(specIn);
  const pack = loadPack(spec.style_pack, opts.root);
  const size = STILL_SIZES[spec.aspect];
  const outDir = path.join(opts.outRoot, spec.client_id, spec.id);
  fs.mkdirSync(outDir, { recursive: true });
  const pngPath = path.join(outDir, "post.png");
  const logs: string[] = [];

  const r = opts.renderer ?? new RemotionRenderer({ entryPoint: path.join(opts.root, "src/remotion/index.ts"), publicDir: path.join(opts.root, "public") });
  try {
    await r.renderStill({
      compositionId: "StillSlide",
      inputProps: {
        kind: "post",
        pack,
        post: spec,
        qa: true,
        width: size.w,
        height: size.h,
        seconds: 1,
      },
      frame: 0,
      outFile: pngPath,
      onLog: (line) => logs.push(line),
    });
  } finally {
    if (!opts.renderer) await r.close();
  }

  const checks = analyzeStillProbe(captureProbe(logs), 1, size.w, size.h);
  const qa: StillQaReport = { pass: checks.every((c) => c.pass), checks };
  writeJson(path.join(outDir, "spec.json"), spec);
  writeJson(path.join(outDir, "qa.json"), qa);

  return { id: spec.id, type: spec.type, aspect: spec.aspect, dir: outDir, png: pngPath, qa };
}

export type AnimatedOfferRenderResult = {
  id: string;
  type: string;
  aspect: string;
  dir: string;
  still_a: string;
  still_b: string;
  mp4?: string;
  qa: StillQaReport;
};

/** Render an Animated Offer / Black Friday post (7 types): stills + optional MP4 + real DOM text QA. */
export async function renderAnimatedOffer(
  specIn: AnimatedOfferSpecInput,
  opts: { root: string; outRoot: string; renderer?: Renderer; renderVideo?: boolean } = { root: process.cwd(), outRoot: path.resolve("out/stills"), renderVideo: true },
): Promise<AnimatedOfferRenderResult> {
  const spec = AnimatedOfferSpec.parse(specIn);
  const pack = loadPack(spec.style_pack, opts.root);
  const size = STILL_SIZES[spec.aspect];
  const outDir = path.join(opts.outRoot, spec.client_id, spec.id);
  fs.mkdirSync(outDir, { recursive: true });

  const stillA = path.join(outDir, "offer_a.png");
  const stillB = path.join(outDir, "offer_b.png");
  const mp4Path = path.join(outDir, "offer.mp4");
  const logs: string[] = [];

  const r = opts.renderer ?? new RemotionRenderer({ entryPoint: path.join(opts.root, "src/remotion/index.ts"), publicDir: path.join(opts.root, "public") });
  try {
    const inputProps = { spec, pack, qa: true, width: size.w, height: size.h };
    await r.renderStill({ compositionId: "AnimatedOffer", inputProps, frame: 30, outFile: stillA });
    await r.renderStill({
      compositionId: "AnimatedOffer",
      inputProps,
      frame: Math.min(135, Math.round(spec.duration_s * 30) - 10),
      outFile: stillB,
      onLog: (line) => logs.push(line),
    });
    if (opts.renderVideo !== false) {
      await r.renderVideo({
        compositionId: "AnimatedOffer",
        inputProps: { ...inputProps, qa: false },
        outFile: mp4Path,
        profile: "final",
      });
    }
  } finally {
    if (!opts.renderer) await r.close();
  }

  const checks = analyzeStillProbe(captureProbe(logs), 1, size.w, size.h);
  const qa: StillQaReport = { pass: checks.every((c) => c.pass), checks };
  writeJson(path.join(outDir, "spec.json"), spec);
  writeJson(path.join(outDir, "qa.json"), qa);

  return {
    id: spec.id,
    type: spec.type,
    aspect: spec.aspect,
    dir: outDir,
    still_a: stillA,
    still_b: stillB,
    mp4: opts.renderVideo !== false ? mp4Path : undefined,
    qa,
  };
}
