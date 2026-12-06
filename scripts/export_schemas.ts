// Export the engine_v1 zod schemas as JSON Schema for the Python engine.
// Usage: tsx scripts/export_schemas.ts [--check]   (--check fails if the committed files are stale)
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { SCHEMAS, CONTRACT_VERSION } from "../contracts/engine_v1/schema";

const dir = path.resolve("contracts/engine_v1/json");
fs.mkdirSync(dir, { recursive: true });
const check = process.argv.includes("--check");
let stale = 0;
for (const [name, schema] of Object.entries(SCHEMAS)) {
  const json = { $id: `rasovate.motion.${CONTRACT_VERSION}.${name}`, ...z.toJSONSchema(schema, { io: "input", unrepresentable: "any" }) };
  const text = JSON.stringify(json, null, 2) + "\n";
  const file = path.join(dir, `${name}.schema.json`);
  if (check) {
    if (!fs.existsSync(file) || fs.readFileSync(file, "utf8") !== text) {
      console.error(`stale: ${file}`);
      stale++;
    }
  } else {
    fs.writeFileSync(file, text);
  }
}
if (stale) process.exit(1);
console.log(check ? "schemas up to date" : `wrote ${Object.keys(SCHEMAS).length} schemas to ${dir}`);
