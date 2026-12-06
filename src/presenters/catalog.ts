// Pure browser-safe stock presenter catalog & schemas (zero Node imports).
import { z } from "zod";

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
  sourcePhotoPath: z.string().optional(),
  derivedAssetPaths: z.array(z.string()).default([]),
});
export type PresenterSpec = z.infer<typeof PresenterSpec>;

export const STOCK_PRESENTERS: PresenterSpec[] = [
  { id: "host-aria", kind: "stock-human", name: "Aria", seed: 101, palette: { skin: "#F1C7A8", hair: "#271E30", outfit: "#2563EB", accent: "#60A5FA", bg: "#EFF6FF" }, derivedAssetPaths: [] },
  { id: "host-dev", kind: "stock-human", name: "Dev", seed: 102, palette: { skin: "#C68652", hair: "#18181B", outfit: "#0F766E", accent: "#2DD4BF", bg: "#F0FDFA" }, derivedAssetPaths: [] },
  { id: "host-noor", kind: "stock-human", name: "Noor", seed: 103, palette: { skin: "#DDA982", hair: "#1F2937", outfit: "#7C3AED", accent: "#C4B5FD", bg: "#F5F3FF" }, derivedAssetPaths: [] },
  { id: "host-sam", kind: "stock-human", name: "Sam", seed: 104, palette: { skin: "#8D5524", hair: "#111827", outfit: "#EA580C", accent: "#FDBA74", bg: "#FFF7ED" }, derivedAssetPaths: [] },
  { id: "mascot-bot", kind: "mascot", name: "Raso Bot", seed: 201, palette: { skin: "#E2E8F0", hair: "#0F172A", outfit: "#06B6D4", accent: "#22D3EE", bg: "#0B1120" }, derivedAssetPaths: [] },
  { id: "mascot-owl", kind: "mascot", name: "Sage Owl", seed: 202, palette: { skin: "#FDE68A", hair: "#78350F", outfit: "#D97706", accent: "#FBBF24", bg: "#FFFBEB" }, derivedAssetPaths: [] },
  { id: "mascot-spark", kind: "mascot", name: "Spark", seed: 203, palette: { skin: "#FEF08A", hair: "#4C1D95", outfit: "#EC4899", accent: "#F472B6", bg: "#1E1B4B" }, derivedAssetPaths: [] },
];
