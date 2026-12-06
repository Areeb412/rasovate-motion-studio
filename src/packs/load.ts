import fs from "node:fs";
import path from "node:path";
import { Pack } from "./types";

export function packDir(id: string, root = process.cwd()): string {
  return path.join(root, "packs", id);
}

export function loadPack(id: string, root = process.cwd()): Pack {
  const file = path.join(packDir(id, root), "pack.json");
  if (!fs.existsSync(file)) throw new Error(`unknown style pack "${id}"`);
  return Pack.parse(JSON.parse(fs.readFileSync(file, "utf8")));
}

export function listPacks(root = process.cwd()): Pack[] {
  const dir = path.join(root, "packs");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && fs.existsSync(path.join(dir, e.name, "pack.json")))
    .map((e) => loadPack(e.name, root));
}
