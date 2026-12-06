import { describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import job from "../../contracts/engine_v1/fixtures/job_30s.json";
import { MotionService, OPERATIONS } from "../../src/service";
import { MemoryQueue } from "../../src/jobs/queue";
import { buildApi, ROUTES } from "../../src/api/server";
import { buildMcp, MCP_TOOLS } from "../../src/mcp/server";

const mk = () => {
  const jobsDir = fs.mkdtempSync(path.join(os.tmpdir(), "ms-api-"));
  const queue = new MemoryQueue(); // no worker started: nothing renders in these tests
  return { svc: new MotionService({ root: process.cwd(), jobsDir, queue }), queue };
};

describe("REST API", () => {
  it("creates a job, reports status, rejects bad input and unknown jobs", async () => {
    const { svc } = mk();
    const app = buildApi(svc, undefined);
    const c = await app.inject({ method: "POST", url: "/jobs", payload: job });
    expect(c.statusCode).toBe(202);
    expect(c.json()).toEqual({ job_id: job.job_id, status: "queued" });
    const s = await app.inject({ method: "GET", url: `/jobs/${job.job_id}` });
    expect(s.json().status).toBe("queued");
    const bad = await app.inject({ method: "POST", url: "/jobs", payload: { ...job, job_id: "!" } });
    expect(bad.statusCode).toBe(400);
    expect(bad.json().issues.join(" ")).toMatch(/job_id/);
    expect((await app.inject({ method: "GET", url: "/jobs/nope" })).statusCode).toBe(404);
    expect((await app.inject({ method: "POST", url: "/jobs", payload: { ...job, style_pack: "nope" } })).statusCode).toBe(404);
    expect((await app.inject({ method: "GET", url: "/packs" })).json().map((p: { id: string }) => p.id)).toContain("core-flat");
  });
  it("requires the bearer token when one is configured (health stays open)", async () => {
    const { svc } = mk();
    const app = buildApi(svc, "t0ken");
    expect((await app.inject({ method: "GET", url: "/packs" })).statusCode).toBe(401);
    expect((await app.inject({ method: "GET", url: "/packs", headers: { authorization: "Bearer t0ken" } })).statusCode).toBe(200);
    expect((await app.inject({ method: "GET", url: "/health" })).statusCode).toBe(200);
  });
  it("cancel removes a queued job", async () => {
    const { svc, queue } = mk();
    const app = buildApi(svc, undefined);
    await app.inject({ method: "POST", url: "/jobs", payload: job });
    const d = await app.inject({ method: "DELETE", url: `/jobs/${job.job_id}` });
    expect(d.json()).toMatchObject({ cancelled: true, removed_from_queue: true });
    expect(svc.status(job.job_id).status).toBe("cancelled");
    expect(queue.done).toEqual([]);
  });
});

describe("MCP server", () => {
  it("lists the doc 29 tools plus stills and cutaway, and answers a call", async () => {
    const { svc } = mk();
    const server = buildMcp(svc);
    const [a, b] = InMemoryTransport.createLinkedPair();
    await server.connect(a);
    const client = new Client({ name: "test", version: "0" });
    await client.connect(b);
    const tools = (await client.listTools()).tools.map((t) => t.name);
    expect(tools.sort()).toEqual([...MCP_TOOLS].sort());
    const packs = await client.callTool({ name: "motion_list_packs", arguments: {} });
    expect(JSON.stringify(packs.content)).toContain("core-flat");
    const err = await client.callTool({ name: "motion_status", arguments: { job_id: "nope" } });
    expect(err.isError).toBe(true);
  });
});

describe("surface parity (one domain layer)", () => {
  it("every service operation is reachable from REST and MCP", () => {
    const rest = new Set(ROUTES.map((r) => r[2]));
    const mcpOps: Record<string, string> = { motion_create: "create", motion_status: "status", motion_get_plan: "plan", motion_stills: "stills", motion_cancel: "cancel", motion_list_packs: "packs", motion_list_parts: "parts", motion_health: "health", motion_render_cutaway: "cutaway", motion_render_stills: "renderStills" };
    const mcp = new Set(MCP_TOOLS.map((t) => mcpOps[t]));
    for (const op of OPERATIONS) {
      expect(rest.has(op), `REST missing ${op}`).toBe(true);
      expect(mcp.has(op), `MCP missing ${op}`).toBe(true);
    }
  });
});
