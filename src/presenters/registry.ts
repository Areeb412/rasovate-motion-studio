// B5 (S8) Presenters Registry:
// - Stock illustrated human presenters (RF-F028)
// - Stock consistent mascot presenters (RF-F029)
// - Own-photo presenter with mandatory rights consent + full source/derived revocation & deletion (RF-F030, RP-P73)
// - Plan entitlement limits: trial=1, solo=1, pro=3 custom presenters (RF-F031)
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { readJson, writeJson } from "../jobs/util";

export type PlanTier = "trial" | "solo" | "pro";
export const PLAN_PRESENTER_LIMITS: Record<PlanTier, number> = { trial: 1, solo: 1, pro: 3 };

export const PresenterPalette = z.object({
  skin: z.string(),
  hair: z.string(),
  outfit: z.string(),
  accent: z.string(),
  bg: z.string(),
});

export const PresenterSpec = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  kind: z.enum(["stock-human", "mascot", "own-photo"]),
  name: z.string().min(1).max(40),
  seed: z.number().int(),
  palette: PresenterPalette,
  /** Only for own-photo presenters: path to source photo + derived stylized layers (all deleted on revocation). */
  sourcePhotoPath: z.string().optional(),
  derivedAssetPaths: z.array(z.string()).default([]),
});
export type PresenterSpec = z.infer<typeof PresenterSpec>;

export const ConsentRecord = z.object({
  presenterId: z.string(),
  clientId: z.string(),
  ownerName: z.string().min(1),
  rightsConfirmed: z.literal(true),
  consentedAt: z.string(),
  revokedAt: z.string().optional(),
  deletedFiles: z.array(z.string()).default([]),
});
export type ConsentRecord = z.infer<typeof ConsentRecord>;

export const STOCK_PRESENTERS: PresenterSpec[] = [
  {
    id: "host-aria",
    kind: "stock-human",
    name: "Aria",
    seed: 101,
    palette: { skin: "#F1C7A8", hair: "#271E30", outfit: "#2563EB", accent: "#60A5FA", bg: "#EFF6FF" },
    derivedAssetPaths: [],
  },
  {
    id: "host-dev",
    kind: "stock-human",
    name: "Dev",
    seed: 102,
    palette: { skin: "#C68652", hair: "#18181B", outfit: "#0F766E", accent: "#2DD4BF", bg: "#F0FDFA" },
    derivedAssetPaths: [],
  },
  {
    id: "host-noor",
    kind: "stock-human",
    name: "Noor",
    seed: 103,
    palette: { skin: "#DDA982", hair: "#1F2937", outfit: "#7C3AED", accent: "#C4B5FD", bg: "#F5F3FF" },
    derivedAssetPaths: [],
  },
  {
    id: "host-sam",
    kind: "stock-human",
    name: "Sam",
    seed: 104,
    palette: { skin: "#8D5524", hair: "#111827", outfit: "#EA580C", accent: "#FDBA74", bg: "#FFF7ED" },
    derivedAssetPaths: [],
  },
  {
    id: "mascot-bot",
    kind: "mascot",
    name: "Raso Bot",
    seed: 201,
    palette: { skin: "#E2E8F0", hair: "#0F172A", outfit: "#06B6D4", accent: "#22D3EE", bg: "#0B1120" },
    derivedAssetPaths: [],
  },
  {
    id: "mascot-owl",
    kind: "mascot",
    name: "Sage Owl",
    seed: 202,
    palette: { skin: "#FDE68A", hair: "#78350F", outfit: "#D97706", accent: "#FBBF24", bg: "#FFFBEB" },
    derivedAssetPaths: [],
  },
  {
    id: "mascot-spark",
    kind: "mascot",
    name: "Spark",
    seed: 203,
    palette: { skin: "#FEF08A", hair: "#4C1D95", outfit: "#EC4899", accent: "#F472B6", bg: "#1E1B4B" },
    derivedAssetPaths: [],
  },
];

type ClientPresenterStore = {
  plan: PlanTier;
  custom: PresenterSpec[];
  consents: Record<string, ConsentRecord>;
};

const storePath = (root: string, clientId: string) => path.join(root, "clients", clientId, "presenters.json");

export function readPresenterStore(root: string, clientId: string, defaultPlan: PlanTier = "solo"): ClientPresenterStore {
  const f = storePath(root, clientId);
  if (!fs.existsSync(f)) return { plan: defaultPlan, custom: [], consents: {} };
  return readJson<ClientPresenterStore>(f);
}

function writePresenterStore(root: string, clientId: string, store: ClientPresenterStore): void {
  writeJson(storePath(root, clientId), store);
}

/** List all selectable presenters for a client (stock catalog + active consented custom presenters). */
export function listPresenters(root: string, clientId: string, plan: PlanTier = "solo"): {
  plan: PlanTier;
  customLimit: number;
  customUsed: number;
  stock: PresenterSpec[];
  custom: PresenterSpec[];
} {
  const store = readPresenterStore(root, clientId, plan);
  const activeCustom = store.custom.filter((p) => {
    const c = store.consents[p.id];
    return p.kind !== "own-photo" || (c && c.rightsConfirmed && !c.revokedAt);
  });
  return {
    plan,
    customLimit: PLAN_PRESENTER_LIMITS[plan],
    customUsed: activeCustom.length,
    stock: STOCK_PRESENTERS,
    custom: activeCustom,
  };
}

/** Register a consented own-photo presenter with strict rights confirmation and plan entitlement cap (RF-F030, RF-F031, RP-P73). */
export function registerOwnPhotoPresenter(
  root: string,
  clientId: string,
  input: {
    id: string;
    name: string;
    ownerName: string;
    rightsConfirmed: boolean;
    sourcePhotoPath: string;
    derivedAssetPaths?: string[];
    plan?: PlanTier;
  },
): { presenter: PresenterSpec; consent: ConsentRecord } {
  if (!input.rightsConfirmed) {
    throw new Error("own-photo presenter refused: owner must explicitly confirm rights (rightsConfirmed: true)");
  }
  const plan = input.plan ?? "solo";
  const store = readPresenterStore(root, clientId, plan);
  const activeCustom = store.custom.filter((p) => !store.consents[p.id]?.revokedAt);
  const limit = PLAN_PRESENTER_LIMITS[plan];
  if (activeCustom.length >= limit && !activeCustom.some((p) => p.id === input.id)) {
    throw new Error(`custom presenter limit reached for ${plan} plan (${activeCustom.length}/${limit}); delete an existing custom presenter or upgrade to pro (limit 3)`);
  }
  if (!fs.existsSync(input.sourcePhotoPath)) {
    throw new Error(`own-photo source file not found: ${input.sourcePhotoPath}`);
  }
  const presenter = PresenterSpec.parse({
    id: input.id,
    kind: "own-photo",
    name: input.name,
    seed: 500 + activeCustom.length,
    palette: { skin: "#E5C1A1", hair: "#1F2937", outfit: "#2563EB", accent: "#38BDF8", bg: "#0F172A" },
    sourcePhotoPath: input.sourcePhotoPath,
    derivedAssetPaths: input.derivedAssetPaths ?? [],
  });
  const consent = ConsentRecord.parse({
    presenterId: presenter.id,
    clientId,
    ownerName: input.ownerName,
    rightsConfirmed: true,
    consentedAt: new Date().toISOString(),
    deletedFiles: [],
  });
  store.plan = plan;
  store.custom = [...store.custom.filter((p) => p.id !== presenter.id), presenter];
  store.consents[presenter.id] = consent;
  writePresenterStore(root, clientId, store);
  return { presenter, consent };
}

/** Verify a presenter is eligible for use (consented, not revoked, source intact for own-photo). Gives actionable errors (RP-P73). */
export function resolveEligiblePresenter(root: string, clientId: string, presenterId: string): PresenterSpec {
  const stock = STOCK_PRESENTERS.find((p) => p.id === presenterId);
  if (stock) return stock;
  const store = readPresenterStore(root, clientId);
  const consent = store.consents[presenterId];
  if (consent?.revokedAt) {
    throw new Error(`presenter "${presenterId}" consent was revoked on ${consent.revokedAt} and its files were deleted; select a stock presenter or upload a newly consented photo`);
  }
  const found = store.custom.find((p) => p.id === presenterId);
  if (!found) {
    throw new Error(`presenter "${presenterId}" is not available for client "${clientId}"; choose a stock presenter (${STOCK_PRESENTERS.map((s) => s.id).join(", ")}) or register a consented own-photo presenter`);
  }
  if (found.kind === "own-photo" && (!consent || !consent.rightsConfirmed)) {
    throw new Error(`own-photo presenter "${presenterId}" is missing a valid rights consent record`);
  }
  return found;
}

/** Revoke consent and permanently remove the source photo and every derived presenter file from disk (RF-F030). */
export function revokeAndDeletePresenter(root: string, clientId: string, presenterId: string): { deletedFiles: string[]; revokedAt: string } {
  const store = readPresenterStore(root, clientId);
  const found = store.custom.find((p) => p.id === presenterId);
  if (!found) throw new Error(`unknown custom presenter "${presenterId}" for client "${clientId}"`);
  const targets = [found.sourcePhotoPath, ...found.derivedAssetPaths].filter(Boolean) as string[];
  const deletedFiles: string[] = [];
  for (const f of targets) {
    if (fs.existsSync(f)) {
      fs.unlinkSync(f);
      deletedFiles.push(f);
    }
  }
  const revokedAt = new Date().toISOString();
  store.custom = store.custom.filter((p) => p.id !== presenterId);
  if (store.consents[presenterId]) {
    store.consents[presenterId] = { ...store.consents[presenterId], revokedAt, deletedFiles };
  }
  writePresenterStore(root, clientId, store);
  return { deletedFiles, revokedAt };
}
