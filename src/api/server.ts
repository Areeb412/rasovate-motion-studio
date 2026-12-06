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
  ["POST", "/jobs/:id/beats/:beat/notes", "revise"],
  ["POST", "/jobs/:id/undo", "undo"],
  ["GET", "/jobs/:id/history", "history"],
  ["POST", "/styles/preview", "stylePreview"],
  ["POST", "/styles/clone", "cloneStyle"],
  ["POST", "/jobs/:id/covers", "covers"],
  ["POST", "/jobs/:id/repurpose", "repurpose"],
  ["POST", "/clients/:client/rules", "saveRule"],
  ["GET", "/clients/:client/rules", "rules"],
  ["POST", "/stills/carousel", "renderCarousel"],
  ["POST", "/stills/post", "renderPost"],
  ["POST", "/stills/offer", "renderOffer"],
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
    const code = /unknown job|not ready|unknown style pack|no beat/.test(msg) ? 404 : /refused|required|nothing to undo/.test(msg) ? 422 : 500;
    return reply.code(code).send({ error: msg });
  });
  type P = { id: string; file?: string; beat?: string; client?: string };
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
  app.post("/jobs/:id/beats/:beat/notes", async (req, reply) => {
    const p = req.params as P;
    const body = (req.body ?? {}) as { note?: string };
    if (!body.note) return reply.code(400).send({ error: "note required" });
    return reply.code(202).send(await svc.revise(p.id, Number(p.beat), body.note));
  });
  app.post("/jobs/:id/undo", async (req, reply) => reply.code(202).send(await svc.undo((req.params as P).id)));
  app.get("/jobs/:id/history", async (req) => svc.history((req.params as P).id));
  app.post("/styles/preview", async (req, reply) => {
    const b = (req.body ?? {}) as { pack: string; sliders?: Record<string, unknown>; dna?: Record<string, unknown> };
    return reply.code(202).send(await svc.stylePreview(b.pack, b.sliders as never, b.dna as never));
  });
  app.post("/styles/clone", async (req, reply) => {
    const b = (req.body ?? {}) as { pack?: string; dna: Record<string, unknown>; sliders?: Record<string, unknown> };
    return reply.code(202).send(await svc.cloneStyle(b.dna as never, b.pack, b.sliders as never));
  });
  app.post("/jobs/:id/covers", async (req, reply) => reply.code(202).send(await svc.covers((req.params as P).id)));
  app.post("/jobs/:id/repurpose", async (req, reply) => reply.code(202).send(await svc.repurpose((req.params as P).id)));
  app.post("/clients/:client/rules", async (req) => {
    const b = (req.body ?? {}) as { rule: unknown; source?: string };
    return svc.saveRule((req.params as P).client!, b.rule as never, b.source);
  });
  app.get("/clients/:client/rules", async (req) => svc.rules((req.params as P).client!));
  app.post("/stills/carousel", async (req, reply) => reply.code(202).send(await svc.renderCarousel(req.body as never)));
  app.post("/stills/post", async (req, reply) => reply.code(202).send(await svc.renderPost(req.body as never)));
  app.post("/stills/offer", async (req, reply) => reply.code(202).send(await svc.renderOffer(req.body as never)));
  return app;
}
