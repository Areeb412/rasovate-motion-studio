// Builder pool (doc 29 s5 step 3, doc 30 S5): N parallel `codex exec` runs, each writing ONE missing part from the
// part template, only after the reuse check found nothing. Each candidate is linted (one retry with the lint errors),
// test-rendered alone with the QA probe, and saved to the client library once it passes.
import fs from "node:fs";
import path from "node:path";
import type { BeatPlan, PartRef } from "../../contracts/engine_v1/schema";
import type { Pack } from "../packs/types";
import type { RunContext, PartsStep } from "../jobs/runner";
import { runCodex, type CodexResult } from "./codex";
import { lintPart } from "./lint";
import { approve, dropCandidate, regenerateIndex, stageCandidate } from "./library";
import { readLibrary, partNamesNode } from "./registry_node";
import { RemotionRenderer } from "../render/remotion";
import { QA_TAG, type ProbeFrame } from "../remotion/reel/frames";
import { makeGrounding, textSlots } from "../plan/grounding";
import { sha } from "../jobs/util";

export type PartRequest = { name: string; props: Record<string, unknown>; spec: string };

const SKILL = (root: string) => fs.readFileSync(path.join(root, "skills/part-builder/SKILL.md"), "utf8");

export function partPrompt(root: string, req: PartRequest, pack: Pack, lintErrors?: string[], previous?: string): string {
  return [
    SKILL(root),
    "",
    "## Request",
    "```json",
    JSON.stringify({ name: req.name, what: req.spec, example_props: req.props, pack: { id: pack.id, family: pack.family, tokens: pack.tokens, motion: pack.motion, never: pack.never } }, null, 1),
    "```",
    lintErrors?.length ? `\n## Your previous attempt failed the lint. Fix every item:\n${lintErrors.map((e) => `- ${e}`).join("\n")}\n\nPrevious part.tsx:\n\`\`\`tsx\n${previous ?? ""}\n\`\`\`` : "",
  ].join("\n");
}

/** Missing parts with their requests, from the plan (first use defines the example props). */
export function missingParts(plan: BeatPlan, known: Set<string>): PartRequest[] {
  const seen = new Map<string, PartRequest>();
  for (const p of plan.beats.flatMap((b) => b.parts as PartRef[])) {
    if (known.has(p.part) || seen.has(p.part)) continue;
    seen.set(p.part, { name: p.part, props: p.props, spec: p.spec ?? `A part named ${p.part}` });
  }
  return [...seen.values()];
}

async function buildOne(root: string, req: PartRequest, pack: Pack, ctx: RunContext): Promise<{ source: string; runs: CodexResult[] }> {
  const runs: CodexResult[] = [];
  const first = await runCodex({ prompt: partPrompt(root, req, pack), expect: ["part.tsx"], jobId: path.basename(ctx.dir), purpose: `part-builder:${req.name}`, timeoutMs: 900_000 }, ctx.ledger);
  runs.push(first);
  let source = fs.readFileSync(first.files["part.tsx"], "utf8");
  let lint = lintPart(source, req.name);
  if (!lint.ok) {
    ctx.log(`part ${req.name}: lint failed (${lint.errors.length}), one retry`);
    const second = await runCodex({ prompt: partPrompt(root, req, pack, lint.errors, source), expect: ["part.tsx"], jobId: path.basename(ctx.dir), purpose: `part-builder:${req.name}:retry`, timeoutMs: 900_000 }, ctx.ledger);
    runs.push(second);
    source = fs.readFileSync(second.files["part.tsx"], "utf8");
    lint = lintPart(source, req.name);
    if (!lint.ok) throw new Error(`part ${req.name}: lint failed twice: ${lint.errors.join("; ")}`);
  }
  return { source, runs };
}

export type PoolOptions = { size?: number; clientId: string; testRender?: boolean };

export function builderPool(opts: PoolOptions): PartsStep {
  return async (plan, pack, ctx) => {
    const root = ctx.root;
    const reqs = missingParts(plan, new Set([...pack.parts, ...partNamesNode(root)]));
    const built: string[] = [];
    const failed: string[] = [];
    if (!reqs.length) return { built, failed };
    const size = Math.max(1, opts.size ?? Number(process.env.MS_BUILDER_POOL ?? 3));
    ctx.log(`builder pool: ${reqs.length} part(s), ${size} in parallel`);
    // 1. write + lint in parallel (Codex runs are remote; the VPS just waits)
    const results: { req: PartRequest; source?: string; error?: string }[] = [];
    for (let i = 0; i < reqs.length; i += size) {
      const batch = reqs.slice(i, i + size);
      const done = await Promise.all(batch.map(async (req) => {
        try {
          return { req, source: (await buildOne(root, req, pack, ctx)).source };
        } catch (e) {
          return { req, error: String((e as Error).message) };
        }
      }));
      results.push(...done);
    }
    for (const r of results.filter((x) => x.error)) {
      failed.push(r.req.name);
      ctx.log(`part ${r.req.name}: ${r.error}`);
    }
    const ok = results.filter((x) => x.source);
    if (!ok.length) return { built, failed };
    // 2. stage candidates and test-render each alone (one bundle for all of them)
    const staged = ok.map((r) => ({ ...r, rel: stageCandidate(root, opts.clientId, r.req.name, r.source!) }));
    regenerateIndex(root, [...readLibrary(root), ...staged.map((s) => ({ name: s.req.name, file: s.rel }))]);
    const renderer = new RemotionRenderer({ entryPoint: path.join(root, "src/remotion/index.ts"), publicDir: path.join(root, "public") });
    const box = { x: 64, y: 560, w: 856, h: 720 };
    try {
      for (const s of staged) {
        const issues: string[] = [];
        if (opts.testRender !== false) {
          const probes: ProbeFrame[] = [];
          const g = makeGrounding({ script: plan.beats.map((b) => b.words).join(" "), args: textSlots(s.req.props) });
          for (const f of [6, 30, 75]) {
            await renderer.renderStill({
              compositionId: "PartPreview",
              inputProps: { part: s.req.name, props: s.req.props, pack, box, seconds: 3 },
              frame: f,
              outFile: path.join(ctx.dir, "parts", `${s.req.name}_f${f}.png`),
              onLog: (t) => {
                const at = t.indexOf(QA_TAG);
                if (at >= 0) probes.push(JSON.parse(t.slice(at + QA_TAG.length)));
              },
            });
          }
          for (const fr of probes)
            for (const t of fr.texts.filter((x) => x.opacity > 0.05 && x.w > 0)) {
              if (t.x < box.x - 2 || t.y < box.y - 2 || t.x + t.w > box.x + box.w + 2 || t.y + t.h > box.y + box.h + 2) issues.push(`text "${t.text}" leaves its box`);
              if (t.fontPx < pack.tokens.type.minText) issues.push(`text "${t.text}" ${t.fontPx}px < ${pack.tokens.type.minText}px`);
              for (const gi of g.check(t.text)) issues.push(`ungrounded "${gi.token}"`);
            }
        }
        if (issues.length) {
          failed.push(s.req.name);
          dropCandidate(root, s.rel);
          ctx.log(`part ${s.req.name}: test render failed: ${[...new Set(issues)].slice(0, 4).join("; ")}`);
        } else {
          approve(root, { name: s.req.name, client_id: opts.clientId, file: s.rel, approved: new Date().toISOString(), source: "builder-pool", prompt_hash: sha(s.source!).slice(0, 16), tags: [pack.family] });
          built.push(s.req.name);
          ctx.registry.add(s.req.name);
        }
      }
    } finally {
      await renderer.close();
    }
    return { built, failed };
  };
}
