// Compile every `packs/*/card.md` into pack.json, tokens.json, motion.json, never.json, and prompt.md.
import fs from "node:fs";
import path from "node:path";
import { compileCardDir } from "../src/packs/card";

const root = path.resolve("packs");
const dirs = fs
  .readdirSync(root, { withFileTypes: true })
  .filter((e) => e.isDirectory() && e.name !== "variants" && fs.existsSync(path.join(root, e.name, "card.md")))
  .map((e) => path.join(root, e.name))
  .sort();

let count = 0;
for (const d of dirs) {
  const res = compileCardDir(d);
  console.log(`compiled ${res.pack.id} (${res.pack.family}, ${res.pack.parts.length} parts)`);
  count++;
}
console.log(`done: ${count} style cards compiled`);
