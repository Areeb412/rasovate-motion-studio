// Job API (doc 29 s3): internal only. Binds 127.0.0.1 unless MS_API_HOST says otherwise; when MS_API_TOKEN is set every
// request needs "Authorization: Bearer <token>" (the token lives in the client's VPS secret store; never logged).
import Fastify, { type FastifyInstance } from "fastify";
import fs from "node:fs";
import path from "node:path";
import { ZodError } from "zod";
import { MotionService } from "../service";

export const ROUTES = [
  ["POST", "/jobs", "create"],
  ["GET", "/jobs/:id", "status"],
  ["GET", "/jobs/:id/plan", "plan"],
  ["GET", "/jobs/:id/stills", "stills"],
  ["GET", "/jobs/:id/stills/:file", "stills"],
  ["DELETE", "/jobs/:id", "cancel"],
  ["GET", "/packs", "packs"],
  ["GET", "/parts", "parts"],
  ["GET", "/health", "health"],
  ["POST", "/cutaways", "cutaway"],
  ["POST", "/jobs/:id/stills", "renderStills"],
] as const;

export function buildApi(svc: MotionService, token = process.env.MS_API_TOKEN): FastifyInstance {
  const app = Fastify({ logger: false, bodyLimit: 8 * 1024 * 1024 });
  app.addHook("onRequest", async (req, reply) => {
    if (!token || req.url === "/health") return;
    if (req.headers.authorization !== `Bearer ${token}`) return reply.code(401).send({ error: "unauthorized" });
  });
  app.setErrorHandler((err, _req, reply) => {
    if (err instanceof ZodError) return reply.code(400).send({ error: "invalid input", issues: err.issues.map((i) => `${i.path.join(".")}: ${i.message}`) });
    const msg = String((err as Error)?.message ?? err);
    const code = /unknown job|not ready|unknown style pack/.test(msg) ? 404 : /refused|required/.test(msg) ? 422 : 500;
    return reply.code(code).send({ error: msg });
  });
  type P = { id: string; file?: string };
  app.post("/jobs", async (req, reply) => reply.code(202).send(await svc.create(req.body as never)));
  app.get("/jobs/:id", async (req) => svc.status((req.params as P).id));
  app.get("/jobs/:id/plan", async (req) => svc.plan((req.params as P).id));
  app.get("/jobs/:id/stills", async (req) => svc.stills((req.params as P).id).files);
  app.get("/jobs/:id/stills/:file", async (req, reply) => {
    const { id, file } = req.params as P;
    const s = svc.stills(id);
    if (!file || !s.files.includes(file)) return reply.code(404).send({ error: "no such still" });
    return reply.type("image/png").send(fs.createReadStream(path.join(s.dir, file)));
  });
  app.delete("/jobs/:id", async (req) => svc.cancel((req.params as P).id));
  app.get("/packs", async () => svc.packs());
  app.get("/parts", async (req) => {
    const q = req.query as { pack?: string; tag?: string };
    return svc.parts(q.pack, q.tag);
  });
  app.get("/health", async () => svc.health());
  app.post("/cutaways", async (req, reply) => reply.code(202).send(await svc.cutaway(req.body as never)));
  app.post("/jobs/:id/stills", async (req, reply) => reply.code(202).send(await svc.renderStills((req.params as P).id, (req.body as { frames?: number[] } | undefined)?.frames)));
  return app;
}
