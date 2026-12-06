// MCP server for Hermes (doc 29 s6 + motion_render_stills / motion_render_cutaway). Same domain layer as REST and CLI.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { Job } from "../../contracts/engine_v1/schema";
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
  for (const [name, fn] of Object.entries(extra)) {
    s.registerTool(name, { description: `${name} (see docs/MCP.md)`, inputSchema: { args: z.record(z.string(), z.unknown()) } }, async ({ args }) => wrap(() => fn(args))());
  }
  return s;
}

export async function runMcpStdio(svc: MotionService): Promise<void> {
  await buildMcp(svc).connect(new StdioServerTransport());
}
