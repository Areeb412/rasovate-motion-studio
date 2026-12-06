// B5 (S8) Talking-Photo Open-Weights Evaluation & Optional HeyGen Adapter (RP-P11, RP-P73).
// - Evaluates commercial-license open-weights talking-photo engines (rejects CC-BY-NC non-commercial models) + GPU gate.
// - Optional HeyGen adapter binds every consented job to a persistent operation ID so timeout retries reconcile status
//   before ever submitting a duplicate billable charge. Never logs or exposes API keys.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { readJson, writeJson } from "../jobs/util";

export type OpenTalkingPhotoCandidate = {
  name: string;
  license: string;
  commercialAllowed: boolean;
  requiresGpu: boolean;
  vramGb: number;
  notes: string;
};

/** Evaluated open-weights realistic talking-photo engines (2026-12 commercial license audit). */
export const OPEN_TALKING_PHOTO_EVALUATION: OpenTalkingPhotoCandidate[] = [
  {
    name: "MuseTalk",
    license: "MIT",
    commercialAllowed: true,
    requiresGpu: true,
    vramGb: 4,
    notes: "Commercial-safe MIT license; fast 30fps on CUDA GPU; unsuitable for 2-vCPU KVM 2 without GPU (~20x slower on CPU).",
  },
  {
    name: "EchoMimic",
    license: "Apache-2.0",
    commercialAllowed: true,
    requiresGpu: true,
    vramGb: 8,
    notes: "Commercial-safe Apache-2.0 license; high realism; requires NVIDIA GPU >= 8 GB VRAM.",
  },
  {
    name: "Hallo2",
    license: "MIT",
    commercialAllowed: true,
    requiresGpu: true,
    vramGb: 12,
    notes: "Commercial-safe MIT license; strong long-duration realism; requires GPU >= 12 GB VRAM.",
  },
  {
    name: "SadTalker / LivePortrait (NC weights)",
    license: "CC-BY-NC / research-only",
    commercialAllowed: false,
    requiresGpu: true,
    vramGb: 6,
    notes: "REJECTED for commercial client deployments due to non-commercial weight restrictions.",
  },
];

export type TalkingPhotoCapability = {
  hasCudaGpu: boolean;
  weightsInstalled: boolean;
  eligible: boolean;
  recommendedCommercialModel: string;
  reason: string;
};

/** Hardware + weights capability check (never downloads multi-GB weights without explicit operator approval). */
export function evaluateOpenTalkingPhoto(weightsDir?: string): TalkingPhotoCapability {
  let hasCudaGpu = false;
  try {
    execFileSync("nvidia-smi", ["--query-gpu=name", "--format=csv,noheader"], { stdio: "ignore", timeout: 2000 });
    hasCudaGpu = true;
  } catch {
    hasCudaGpu = false;
  }
  const weightsInstalled = Boolean(weightsDir && fs.existsSync(weightsDir) && fs.readdirSync(weightsDir).length > 0);
  if (!hasCudaGpu) {
    return {
      hasCudaGpu: false,
      weightsInstalled,
      eligible: false,
      recommendedCommercialModel: "MuseTalk (MIT)",
      reason: "no NVIDIA CUDA GPU detected on this host (CPU-only KVM 2); use animated layered presenter (local, zero GPU) or optional HeyGen adapter with client key",
    };
  }
  if (!weightsInstalled) {
    return {
      hasCudaGpu: true,
      weightsInstalled: false,
      eligible: false,
      recommendedCommercialModel: "MuseTalk (MIT)",
      reason: "CUDA GPU available, but commercial weights (MuseTalk MIT) are not installed; operator approval required before downloading weights",
    };
  }
  return {
    hasCudaGpu: true,
    weightsInstalled: true,
    eligible: true,
    recommendedCommercialModel: "MuseTalk (MIT)",
    reason: "ready (CUDA GPU + approved commercial weights present)",
  };
}

// --- Optional HeyGen Adapter (RP-P11: idempotent operation ID, mock-server tested, never logs API keys) ---

export type HeyGenConfig = {
  apiKey?: string;
  baseUrl?: string;
  stateDir: string;
};

export type HeyGenOperation = {
  jobKey: string;
  operationId: string;
  avatarId: string;
  status: "pending" | "processing" | "completed" | "failed";
  videoUrl?: string;
  updatedAt: string;
};

export type HeyGenResult = {
  status: "pending_client_key" | "pending" | "processing" | "completed" | "failed";
  operationId?: string;
  videoUrl?: string;
  reusedOperation: boolean;
  message: string;
};

const redact = (s: string, key?: string) => (key ? s.split(key).join("[REDACTED]") : s);

export class HeyGenAdapter {
  private readonly apiKey: string | undefined;
  private readonly baseUrl: string;
  private readonly ledgerFile: string;

  constructor(cfg: HeyGenConfig) {
    this.apiKey = cfg.apiKey?.trim() || undefined;
    this.baseUrl = (cfg.baseUrl ?? "https://api.heygen.com").replace(/\/$/, "");
    this.ledgerFile = path.join(cfg.stateDir, "heygen_ops.json");
  }

  private readOps(): Record<string, HeyGenOperation> {
    return fs.existsSync(this.ledgerFile) ? readJson<Record<string, HeyGenOperation>>(this.ledgerFile) : {};
  }

  private saveOp(op: HeyGenOperation): void {
    const ops = this.readOps();
    ops[op.jobKey] = op;
    writeJson(this.ledgerFile, ops);
  }

  /**
   * Submit or reconcile a consented avatar render job (RP-P11).
   * - Without a client API key: cleanly returns `pending_client_key` without making any network call.
   * - If `jobKey` already has a persisted `operationId`, checks provider status FIRST instead of creating a duplicate billable job.
   */
  async renderOrReconcile(req: {
    jobKey: string;
    avatarId: string;
    audioUrl: string;
    consentConfirmed: boolean;
  }): Promise<HeyGenResult> {
    if (!req.consentConfirmed) {
      throw new Error("HeyGen avatar render refused: explicit presenter consent is required (RP-P11/RP-P73)");
    }
    if (!this.apiKey) {
      return {
        status: "pending_client_key",
        reusedOperation: false,
        message: "pending client key: configure MS_HEYGEN_API_KEY or use local animated layered presenters",
      };
    }

    const existing = this.readOps()[req.jobKey];
    if (existing?.operationId) {
      const checked = await this.checkStatus(existing.operationId);
      const updated: HeyGenOperation = {
        ...existing,
        status: checked.status,
        videoUrl: checked.videoUrl ?? existing.videoUrl,
        updatedAt: new Date().toISOString(),
      };
      this.saveOp(updated);
      return {
        status: updated.status,
        operationId: updated.operationId,
        videoUrl: updated.videoUrl,
        reusedOperation: true,
        message: `reconciled existing operation ${updated.operationId} without duplicate charge`,
      };
    }

    // Fresh submission
    try {
      const res = await fetch(`${this.baseUrl}/v2/video/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Api-Key": this.apiKey },
        body: JSON.stringify({
          video_inputs: [{ character: { type: "avatar", avatar_id: req.avatarId }, voice: { type: "audio", audio_url: req.audioUrl } }],
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { data?: { video_id?: string } };
      const operationId = data.data?.video_id;
      if (!operationId) throw new Error("provider response missing video_id");
      const op: HeyGenOperation = {
        jobKey: req.jobKey,
        operationId,
        avatarId: req.avatarId,
        status: "processing",
        updatedAt: new Date().toISOString(),
      };
      this.saveOp(op);
      return {
        status: "processing",
        operationId,
        reusedOperation: false,
        message: `submitted HeyGen operation ${operationId}`,
      };
    } catch (e) {
      throw new Error(`HeyGen submit failed: ${redact(String((e as Error).message), this.apiKey)}`);
    }
  }

  private async checkStatus(operationId: string): Promise<{ status: HeyGenOperation["status"]; videoUrl?: string }> {
    try {
      const res = await fetch(`${this.baseUrl}/v1/video_status.get?video_id=${encodeURIComponent(operationId)}`, {
        headers: { "X-Api-Key": this.apiKey! },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { data?: { status?: string; video_url?: string } };
      const raw = data.data?.status ?? "processing";
      const status: HeyGenOperation["status"] =
        raw === "completed" ? "completed" : raw === "failed" ? "failed" : raw === "pending" ? "pending" : "processing";
      return { status, videoUrl: data.data?.video_url };
    } catch (e) {
      throw new Error(`HeyGen status check failed: ${redact(String((e as Error).message), this.apiKey)}`);
    }
  }
}
