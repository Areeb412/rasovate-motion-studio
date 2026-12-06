// Part names as Node sees them (no React import): core parts + the approved client library (manifest written by the builder pool).
import fs from "node:fs";
import path from "node:path";

export const CORE_PART_NAMES = [
  "icon-cards",
  "stat",
  "steps",
  "checklist",
  "phone",
  "flow",
  "hero-image",
  "media",
  "node-graph",
  "bar-chart",
  "terminal",
  "browser",
  "notification",
  "timeline",
  "badge-stamp",
  "equation",
  "metric-grid",
  "flat-scene",
  "isotype-grid",
  "compare-split",
  "quiz-countdown",
  "top5-countdown",
  "tier-list",
  "chat-story",
  "versus-split",
  "myth-or-fact",
  "recipe-steps",
  "market-tape",
  "timeline-rail",
  "isotype-stat",
  "live-leaderboard",
  "scene-3d",
  "shadow-puppets",
  "visual-novel",
  "rubber-hose",
  "flat-cartoon",
  "presenter-stage",
  "section-a-stage",
] as const;

export type LibraryEntry = { name: string; client_id: string; file: string; approved: string; source: "builder-pool"; prompt_hash: string; props_schema?: Record<string, unknown>; tags?: string[] };

export const libraryManifest = (root = process.cwd()) => path.join(root, "src/remotion/parts/library/manifest.json");

export function readLibrary(root = process.cwd()): LibraryEntry[] {
  const f = libraryManifest(root);
  return fs.existsSync(f) ? (JSON.parse(fs.readFileSync(f, "utf8")) as LibraryEntry[]) : [];
}

export function partNamesNode(root = process.cwd()): string[] {
  return [...CORE_PART_NAMES, ...readLibrary(root).map((e) => e.name)];
}
