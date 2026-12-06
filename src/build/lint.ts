// Lint for Codex-written parts (doc 29 s8). Codex code only ever runs inside the render browser, and only after this passes.
import { transformSync } from "esbuild";

export const ALLOWED_IMPORTS = [
  /^react$/,
  /^remotion$/,
  /^@remotion\/(shapes|paths|noise|motion-blur|three)$/,
  /^lucide-react$/,
  /^@tabler\/icons-react$/,
  /^d3-(scale|shape|array|interpolate|ease|path|hierarchy|geo)$/,
  /^three$/,
  /^@react-three\/(fiber|drei)$/,
  /^katex$/,
  /^\.\.\/\.\.\/core$/, // PartProps type + shared helpers
  /^\.\.\/core$/,
];

const FORBIDDEN: [RegExp, string][] = [
  [/\bfetch\s*\(/, "network: fetch"],
  [/\bXMLHttpRequest\b/, "network: XMLHttpRequest"],
  [/\bWebSocket\b/, "network: WebSocket"],
  [/\bEventSource\b/, "network: EventSource"],
  [/navigator\.sendBeacon/, "network: sendBeacon"],
  [/\beval\s*\(/, "eval"],
  [/\bnew\s+Function\s*\(/, "Function constructor"],
  [/\bimport\s*\(/, "dynamic import"],
  [/\brequire\s*\(/, "require"],
  [/\bMath\.random\s*\(/, "Math.random (use remotion random(seed))"],
  [/\bDate\b/, "Date (renders must be deterministic)"],
  [/\bperformance\.now\b/, "performance.now"],
  [/\bset(Timeout|Interval)\s*\(/, "timers (animate from useCurrentFrame)"],
  [/\brequestAnimationFrame\b/, "requestAnimationFrame"],
  [/\b(localStorage|sessionStorage|indexedDB|document\.cookie)\b/, "storage"],
  [/\bwindow\.location\b|\blocation\.href\b/, "navigation"],
  [/\bprocess\.|\bglobalThis\b/, "process/globalThis"],
  [/dangerouslySetInnerHTML/, "raw HTML injection"],
  [/<img\b[^>]*src=\{?["'`]https?:/, "remote image"],
  [/url\(\s*["']?https?:/, "remote CSS asset"],
];

export type LintResult = { ok: boolean; errors: string[] };

export function lintPart(source: string, name: string): LintResult {
  const errors: string[] = [];
  let js = "";
  try {
    js = transformSync(source, { loader: "tsx", jsx: "preserve", format: "esm", sourcefile: `${name}.tsx`, legalComments: "none" }).code;
  } catch (e) {
    return { ok: false, errors: [`syntax: ${String((e as Error).message).split("\n")[0]}`] };
  }
  // imports are checked on the source: esbuild drops unused (and type-only) imports from its output
  const src = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  for (const m of src.matchAll(/^\s*import\s(?!type\s)[^'"]*["']([^"']+)["']/gm)) {
    if (!ALLOWED_IMPORTS.some((re) => re.test(m[1]))) errors.push(`import not allowed: ${m[1]}`);
  }
  // string literals are fine for colours/icons; scan code with strings blanked to avoid false hits inside them
  const code = js.replace(/(["'`])(?:\\.|(?!\1)[^\\])*\1/g, '""');
  for (const [re, why] of FORBIDDEN) if (re.test(code) || re.test(js)) errors.push(`forbidden: ${why}`);
  // text only via props: no literal words as JSX children (single symbols and numbers-free punctuation are allowed)
  for (const m of js.matchAll(/>\s*([^<>{}\n]*[A-Za-zÀ-ɏऀ-ॿ]{2,}[^<>{}\n]*)\s*</g)) {
    errors.push(`hard-coded text "${m[1].trim().slice(0, 40)}" (all words must come from props)`);
  }
  if (/scale\(\s*(?:[2-9]|1\.\d*[1-9])/.test(code) && /data-text-slot/.test(js)) errors.push("CSS scale > 1 in a part with text slots (text must stay sharp)");
  if (!/export\s+(const|function)\s+\w+|export\s*\{\s*\w+/.test(js)) errors.push("no exported component");
  if (!/data-text-slot/.test(js) && /props\.\w*(label|text|title|value)/.test(js)) errors.push("text props rendered without data-text-slot (QA cannot see them)");
  return { ok: errors.length === 0, errors };
}
