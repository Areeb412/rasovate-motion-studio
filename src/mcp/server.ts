// MCP server for Hermes (doc 29 s6 + motion_render_stills / motion_render_cutaway). Same domain layer as REST and CLI.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { Job } from "../../contracts/engine_v1/schema";
import { Sliders, StyleDnaLite } from "../packs/builder";
import { StyleRule } from "../plan/brain";
import { AnimatedOfferSpec, CarouselSpec, SinglePostSpec } from "../stills/schema";
import type { MotionService } from "../service";

type Extra = Record<string, (args: Record<string, unknown>) => Promise<unknown> | unknown>;

const ok = (v: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(v, null, 1) }] });
const fail = (e: unknown) => ({ isError: true, content: [{ type: "text" as const, text: String((e as Error)?.message ?? e) }] });
const wrap = (fn: () => unknown) => async () => {
  try {
    return ok(await fn());
  } catch (e) {
    return fail(e);
  }
};

/** Tool names, kept in one list so the surface-parity test can compare them with REST and the service. */
export const MCP_TOOLS = [
  "motion_create",
  "motion_status",
  "motion_get_plan",
  "motion_stills",
  "motion_cancel",
  "motion_list_packs",
  "motion_list_parts",
  "motion_health",
  "motion_render_cutaway",
  "motion_render_stills",
  "motion_revise_beat",
  "motion_undo",
  "motion_history",
  "motion_style_preview",
  "motion_clone_style",
  "motion_build_covers",
  "motion_repurpose",
  "motion_save_rule",
  "motion_list_rules",
  "motion_render_carousel",
  "motion_render_post",
  "motion_render_offer",
] as const;

export function buildMcp(svc: MotionService, extra: Extra = {}): McpServer {
  const s = new McpServer({ name: "rasovate-motion-studio", version: "0.2.0" });
  const id = { job_id: z.string() };
  s.registerTool("motion_create", { description: "Start a motion job (timed script + word times + style pack). Normally the engine calls this for Hermes.", inputSchema: { job: Job } }, async ({ job }) => wrap(() => svc.create(job))());
  s.registerTool("motion_status", { description: "Progress, stage, ETA inputs, errors and the result manifest of a job.", inputSchema: id }, async ({ job_id }) => wrap(() => svc.status(job_id))());
  s.registerTool("motion_get_plan", { description: "The beat plan (and the plan critic's verdict) for review in chat: 'show me the scenes'.", inputSchema: id }, async ({ job_id }) => wrap(() => svc.plan(job_id))());
  s.registerTool("motion_stills", { description: "Contact-sheet stills (3 per beat) of a finished job.", inputSchema: id }, async ({ job_id }) => wrap(() => svc.stills(job_id))());
  s.registerTool("motion_cancel", { description: "Cancel a queued or running job.", inputSchema: id }, async ({ job_id }) => wrap(() => svc.cancel(job_id))());
  s.registerTool("motion_list_packs", { description: "Style packs available on this server.", inputSchema: {} }, async () => wrap(() => svc.packs())());
  s.registerTool("motion_list_parts", { description: "Parts available: core parts (optionally for one pack) and the client's approved library parts.", inputSchema: { pack: z.string().optional(), tag: z.string().optional() } }, async ({ pack, tag }) => wrap(() => svc.parts(pack, tag))());
  s.registerTool("motion_health", { description: "Service health, renderer, packs and the recorded Remotion licence status.", inputSchema: {} }, async () => wrap(() => svc.health())());
  s.registerTool("motion_render_cutaway", { description: "Render 3-8 s motion inserts for a footage edit (job.cutaway_slots with from/to).", inputSchema: { job: Job } }, async ({ job }) => wrap(() => svc.cutaway(job))());
  s.registerTool("motion_render_stills", { description: "Native-resolution PNG stills of chosen frames of a planned job (default: each beat at 60 %).", inputSchema: { job_id: z.string(), frames: z.array(z.number().int().min(0)).optional() } }, async ({ job_id, frames }) => wrap(() => svc.renderStills(job_id, frames))());
  s.registerTool("motion_revise_beat", { description: "Apply a plain-language scene note to one beat, save history, and re-render only that beat.", inputSchema: { job_id: z.string(), beat: z.number().int().min(1), note: z.string().min(1) } }, async ({ job_id, beat, note }) => wrap(() => svc.revise(job_id, beat, note))());
  s.registerTool("motion_undo", { description: "Undo the latest beat revision and re-render from the restored plan.", inputSchema: id }, async ({ job_id }) => wrap(() => svc.undo(job_id))());
  s.registerTool("motion_history", { description: "Revision history of a job's beat plan.", inputSchema: id }, async ({ job_id }) => wrap(() => svc.history(job_id))());
  s.registerTool("motion_style_preview", { description: "Compile bounded style sliders (and optional Style DNA) into a pack variant and queue a 5 s preview render.", inputSchema: { pack: z.string(), sliders: Sliders.partial().optional(), dna: StyleDnaLite.optional() } }, async ({ pack, sliders, dna }) => wrap(() => svc.stylePreview(pack, sliders, dna))());
  s.registerTool("motion_clone_style", { description: "Compile a Reference Lab Style DNA into a pack variant (closeness 0.8) and queue a 5 s preview render.", inputSchema: { dna: StyleDnaLite, pack: z.string().optional(), sliders: Sliders.partial().optional() } }, async ({ dna, pack, sliders }) => wrap(() => svc.cloneStyle(dna, pack, sliders))());
  s.registerTool("motion_build_covers", { description: "Render native hero-beat cover stills at every platform size (9:16, 4:5, 1:1, 16:9).", inputSchema: id }, async ({ job_id }) => wrap(() => svc.covers(job_id))());
  s.registerTool("motion_repurpose", { description: "Repurpose a planned reel into an editable carousel draft (with origin link) plus platform covers.", inputSchema: id }, async ({ job_id }) => wrap(() => svc.repurpose(job_id))());
  s.registerTool("motion_save_rule", { description: "Save a liked style choice to the client brain (style_rules.json + style_rules.md).", inputSchema: { client_id: z.string(), rule: StyleRule, source: z.string().optional() } }, async ({ client_id, rule, source }) => wrap(() => svc.saveRule(client_id, rule, source))());
  s.registerTool("motion_list_rules", { description: "List saved client brain style rules.", inputSchema: { client_id: z.string() } }, async ({ client_id }) => wrap(() => svc.rules(client_id))());
  s.registerTool("motion_render_carousel", { description: "Render a multi-slide carousel (9 format grammars) as PNGs + LinkedIn PDF + contact sheet + optional MP4.", inputSchema: { spec: CarouselSpec } }, async ({ spec }) => wrap(() => svc.renderCarousel(spec))());
  s.registerTool("motion_render_post", { description: "Render a static single post (8 types: quote, stat, tip, announcement, testimonial, before-after, event, offer).", inputSchema: { spec: SinglePostSpec } }, async ({ spec }) => wrap(() => svc.renderPost(spec))());
  s.registerTool("motion_render_offer", { description: "Render an animated offer / Black Friday post (7 types: countdown, low-battery, spin-to-win, billboard, branded-bag, photo-pile, basket-fill).", inputSchema: { spec: AnimatedOfferSpec } }, async ({ spec }) => wrap(() => svc.renderOffer(spec))());
  for (const [name, fn] of Object.entries(extra)) {
    s.registerTool(name, { description: `${name} (see docs/MCP.md)`, inputSchema: { args: z.record(z.string(), z.unknown()) } }, async ({ args }) => wrap(() => fn(args))());
  }
  return s;
}

export async function runMcpStdio(svc: MotionService): Promise<void> {
  await buildMcp(svc).connect(new StdioServerTransport());
}
