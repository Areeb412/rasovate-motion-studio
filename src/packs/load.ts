import fs from "node:fs";
import path from "node:path";
import { Pack } from "./types";

export function packDir(id: string, root = process.cwd()): string {
  const direct = path.join(root, "packs", id);
  if (fs.existsSync(path.join(direct, "pack.json"))) return direct;
  const variant = path.join(root, "packs", "variants", id);
  if (fs.existsSync(path.join(variant, "pack.json"))) return variant;
  return direct;
}

export function loadPack(id: string, root = process.cwd()): Pack {
  const file = path.join(packDir(id, root), "pack.json");
  if (!fs.existsSync(file)) throw new Error(`unknown style pack "${id}"`);
  return Pack.parse(JSON.parse(fs.readFileSync(file, "utf8")));
}

export function saveVariant(pack: Pack, root = process.cwd()): string {
  const parsed = Pack.parse(pack);
  const dir = path.join(root, "packs", "variants", parsed.id);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "pack.json");
  fs.writeFileSync(file, JSON.stringify(parsed, null, 2) + "\n");
  return file;
}

export function listPacks(root = process.cwd(), includeVariants = false): Pack[] {
  const dir = path.join(root, "packs");
  if (!fs.existsSync(dir)) return [];
  const base = fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && e.name !== "variants" && fs.existsSync(path.join(dir, e.name, "pack.json")))
    .map((e) => loadPack(e.name, root));
  if (!includeVariants) return base;
  const vdir = path.join(dir, "variants");
  if (!fs.existsSync(vdir)) return base;
  const vars = fs
    .readdirSync(vdir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && fs.existsSync(path.join(vdir, e.name, "pack.json")))
    .map((e) => loadPack(e.name, root));
  return [...base, ...vars];
}
