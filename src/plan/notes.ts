// Scene notes (ReelFactory RF-F013/F037): a plain-language note on one beat -> a revised beat.
// Common notes are applied deterministically; anything else goes to the Codex scene-director for that beat only.
// The revised plan still passes the critic, and the beat cache re-renders only the beats that changed.
import type { Beat, BeatPlan, Job } from "../../contracts/engine_v1/schema";
import type { Pack } from "../packs/types";
import { bare } from "./words";
import { ICONS, sceneForBeat } from "./scene";
import { planBeats } from "./beats";

export type NoteResult = { beat: Beat; applied: string[]; needsCodex: boolean };

const PART_WORDS: [RegExp, string][] = [
  [/\b(counter|number|stat)\b/, "stat"],
  [/\b(checklist|list|ticks?)\b/, "checklist"],
  [/\b(icons?|cards?)\b/, "icon-cards"],
  [/\b(phone|mock-?up|device)\b/, "phone"],
  [/\b(flow|diagram|arrows?|boxes)\b/, "flow"],
  [/\b(steps?|chip)\b/, "steps"],
  [/\b(image|illustration|picture)\b/, "hero-image"],
];

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function applyNote(plan: BeatPlan, beatId: number, note: string, job: Job, pack: Pack): NoteResult {
  const idx = plan.beats.findIndex((b) => b.id === beatId);
  if (idx < 0) throw new Error(`no beat ${beatId}`);
  const n = note.toLowerCase();
  let b: Beat = structuredClone(plan.beats[idx]);
  const applied: string[] = [];
  const words = b.words.split(/\s+/);
  const style = { ...(b.style ?? {}) };

  if (/\b(bigger|larger|louder|more impact)\b/.test(n)) {
    style.headlineScale = clamp((style.headlineScale ?? 1) * 1.18, 0.7, 1.4);
    applied.push(`headline x${style.headlineScale.toFixed(2)}`);
  }
  if (/\b(smaller|quieter|less)\b/.test(n) && !/less (motion|movement)/.test(n)) {
    style.headlineScale = clamp((style.headlineScale ?? 1) / 1.18, 0.7, 1.4);
    applied.push(`headline x${style.headlineScale.toFixed(2)}`);
  }
  if (/\b(hard cut|just cut|no transition)\b/.test(n)) {
    b.transition_in = "cut";
    applied.push("transition cut");
  }
  for (const t of pack.motion.transitions) if (n.includes(t.replace("-", " ")) || n.includes(t)) {
    b.transition_in = t;
    applied.push(`transition ${t}`);
  }
  if (/\b(no camera|static|stop the zoom|no zoom)\b/.test(n)) {
    b.camera = undefined;
    applied.push("camera off");
  }
  const hl = n.match(/highlight (?:the word )?["']?([\p{L}\p{N}'-]+)["']?/u);
  if (hl) {
    const w = words.find((x) => bare(x) === bare(hl[1]));
    if (w) {
      b.headline = { text: b.headline?.text ?? b.words, highlight: w.replace(/[.,!?;:]+$/u, "") };
      applied.push(`highlight ${w}`);
    }
  }
  const swap = n.match(/\b(swap|replace|change|use|make it)\b/) ? PART_WORDS.find(([re]) => re.test(n.split(/\bfor\b|\bwith\b|\binto\b|\bto\b/).pop() ?? n)) : undefined;
  if (swap && pack.parts.includes(swap[1])) {
    // rebuild this beat with the rule planner, then force the requested part with grounded props
    const pb = planBeats(job.word_times, { duration: job.duration_s }).find((x) => x.id === beatId);
    if (pb) {
      const fresh = sceneForBeat(pb, job.word_times, { ...pack, parts: [swap[1]] }, idx, plan.beats.length);
      if (fresh.parts.length) {
        b.parts = fresh.parts;
        b.layout = fresh.layout;
        applied.push(`part -> ${swap[1]}`);
      } else if (swap[1] === "icon-cards") {
        const icons = words.map((w) => ICONS[bare(w)]).filter(Boolean).slice(0, 3);
        if (icons.length) {
          b.parts = [{ part: "icon-cards", props: { items: icons.map((icon, i) => ({ icon, at: 0.3 + i * 0.6 })) } }];
          applied.push("part -> icon-cards");
        }
      }
    }
  }
  if (/\b(move it up|higher)\b/.test(n)) {
    style.offsetY = clamp((style.offsetY ?? 0) - 60, -240, 240);
    applied.push(`offset ${style.offsetY}px`);
  }
  if (/\b(lower|move it down)\b/.test(n)) {
    style.offsetY = clamp((style.offsetY ?? 0) + 60, -240, 240);
    applied.push(`offset ${style.offsetY}px`);
  }
  if (Object.keys(style).length) b = { ...b, style };
  b.notes = [...b.notes, note];
  return { beat: b, applied, needsCodex: applied.length === 0 };
}
