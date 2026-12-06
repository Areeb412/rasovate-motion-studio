// Grounded text (rule 4): every on-screen word comes from the script, the brand kit or explicit arguments;
// numbers only when they are in the script or the data. Uses the same normalisation as the engine's tokeniser
// (NFC, letters + combining marks + digits, case-folded); see engine_requests.md #3 for the shared tokeniser.
import { bare } from "./words";

export type GroundingSource = { script: string; brandTerms?: string[]; args?: string[]; data?: string[] };
export type GroundingIssue = { text: string; token: string; reason: "not-in-sources" | "number-not-in-script" };

const tokens = (s: string): string[] =>
  s
    .normalize("NFC")
    .split(/[\s/]+/u)
    .map(bare)
    .flatMap((t) => t.split(/(?<=\p{N})(?=\p{L})|(?<=\p{L})(?=\p{N})/u))
    .filter(Boolean);

const isNumber = (t: string) => /\p{N}/u.test(t);
const NUMBER_WORDS = new Set(["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "hundred", "thousand", "million", "billion"]);

export function makeGrounding(src: GroundingSource) {
  const scriptToks = new Set(tokens(src.script));
  const allowed = new Set([...scriptToks, ...(src.brandTerms ?? []).flatMap(tokens), ...(src.args ?? []).flatMap(tokens), ...(src.data ?? []).flatMap(tokens)]);
  const numbersAllowed = new Set([...scriptToks, ...(src.data ?? []).flatMap(tokens)].filter((t) => isNumber(t) || NUMBER_WORDS.has(t)));
  return {
    check(text: string): GroundingIssue[] {
      const out: GroundingIssue[] = [];
      for (const t of tokens(text)) {
        if (isNumber(t) || NUMBER_WORDS.has(t)) {
          if (!numbersAllowed.has(t)) out.push({ text, token: t, reason: "number-not-in-script" });
        } else if (!allowed.has(t)) out.push({ text, token: t, reason: "not-in-sources" });
      }
      return out;
    },
  };
}

/** All string values inside a part's props (text slots), recursively. Keys named icon/kind/variant/src/prompt/name/frame are identifiers or image prompts, not on-screen text. */
export function textSlots(props: unknown, key = ""): string[] {
  if (typeof props === "string") return ["icon", "kind", "variant", "status", "layout", "id", "shape", "src", "media", "name", "frame", "prompt", "spec", "from", "winner", "winnerSide", "cookware", "preset", "presenterId"].includes(key) ? [] : [props];
  if (Array.isArray(props)) return props.flatMap((p) => textSlots(p, key));
  if (props && typeof props === "object") return Object.entries(props).flatMap(([k, v]) => textSlots(v, k));
  return [];
}
