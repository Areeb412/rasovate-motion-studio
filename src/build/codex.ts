// Codex CLI runner (client-installed tool, the client's own ChatGPT sign-in; never an API key here).
// Same invocation as the engine's image provider: `codex exec --skip-git-repo-check --sandbox workspace-write -C <dir>`.
// Every run goes through the usage ledger: same prompt + inputs = same key = cached result, never a second paid run.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import type { UsageLedger } from "../jobs/ledger";
import { sha } from "../jobs/util";

export class CodexUnavailable extends Error {}

export type CodexRun = {
  prompt: string;
  /** files the run must produce, relative to its work dir */
  expect: string[];
  outputSchema?: object;
  enable?: string[];
  images?: string[];
  timeoutMs?: number;
  jobId: string;
  purpose: string;
};

export type CodexResult = { dir: string; files: Record<string, string>; lastMessage: string; cached: boolean; key: string };

export const codexBin = () => process.env.MS_CODEX_BIN ?? path.join(os.homedir(), ".local/bin/codex");

/** Runs Codex once per unique input; results are kept under cache/codex/<key>/. A fake binary can be injected via MS_CODEX_BIN for tests. */
export async function runCodex(r: CodexRun, ledger: UsageLedger, cacheRoot = path.join(process.env.MS_CACHE_DIR ?? path.join(process.cwd(), "cache"), "codex")): Promise<CodexResult> {
  const key = sha({ p: r.prompt, e: r.expect, s: r.outputSchema ?? null, en: r.enable ?? [], i: r.images ?? [] }).slice(0, 24);
  const dir = path.join(cacheRoot, key);
  const have = () => r.expect.every((f) => fs.existsSync(path.join(dir, f)));
  const files = () => Object.fromEntries(r.expect.map((f) => [f, path.join(dir, f)]));
  const last = path.join(dir, "last_message.txt");
  if (have()) {
    ledger.record({ key: `codex:${key}`, kind: "codex_run", job_id: r.jobId, meta: { purpose: r.purpose, cached: true } });
    return { dir, files: files(), lastMessage: fs.existsSync(last) ? fs.readFileSync(last, "utf8") : "", cached: true, key };
  }
  const bin = codexBin();
  if (!fs.existsSync(bin)) throw new CodexUnavailable("Codex CLI not installed; the client installs it and runs `codex login`.");
  fs.mkdirSync(dir, { recursive: true });
  const args = ["exec", "--skip-git-repo-check", "--ephemeral", "--sandbox", "workspace-write", "-C", dir, "-o", last];
  for (const e of r.enable ?? []) args.push("--enable", e);
  for (const i of r.images ?? []) args.push("-i", i);
  if (r.outputSchema) {
    const sf = path.join(dir, "output.schema.json");
    fs.writeFileSync(sf, JSON.stringify(r.outputSchema));
    args.push("--output-schema", sf);
  }
  args.push(r.prompt);
  const t0 = Date.now();
  const code = await new Promise<number>((resolve, reject) => {
    const p = spawn(bin, args, { cwd: dir, stdio: ["ignore", "pipe", "pipe"] });
    let err = "";
    p.stderr.on("data", (d) => (err += d.toString()));
    p.stdout.on("data", () => undefined);
    const to = setTimeout(() => p.kill("SIGTERM"), r.timeoutMs ?? 600_000);
    p.on("error", reject);
    p.on("close", (c) => {
      clearTimeout(to);
      fs.writeFileSync(path.join(dir, "stderr.log"), err.slice(-20000));
      resolve(c ?? 1);
    });
  });
  // the run counts against the plan whether or not it produced the files
  ledger.record({ key: `codex:${key}`, kind: "codex_run", job_id: r.jobId, meta: { purpose: r.purpose, ms: Date.now() - t0, exit: code } });
  if (code !== 0 || !have()) {
    const missing = r.expect.filter((f) => !fs.existsSync(path.join(dir, f)));
    const msg = `codex ${r.purpose} failed (exit ${code}${missing.length ? `, missing ${missing.join(", ")}` : ""})`;
    // keep the evidence, but move it aside so a retry is a fresh run
    fs.renameSync(dir, `${dir}.failed-${Date.now()}`);
    throw new Error(msg);
  }
  return { dir, files: files(), lastMessage: fs.existsSync(last) ? fs.readFileSync(last, "utf8") : "", cached: false, key };
}
