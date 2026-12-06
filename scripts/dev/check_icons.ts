// Which icon names used by the planner are missing from lucide-react's `icons` map? (dev helper)
import { icons } from "lucide-react";
import { ICONS } from "../../src/plan/scene";

const names = new Set(Object.keys(icons));
const missing = [...new Set(Object.values(ICONS))].filter((n) => !names.has(n));
console.log(JSON.stringify({ total: names.size, missing, alertLike: [...names].filter((n) => /Alert|Triangle/.test(n)).slice(0, 12) }));
