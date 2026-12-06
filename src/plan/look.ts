// Look wizard (Ripping RP-P47/P77): format, your video, voice, avatar/presenter, background, motion, finishing.
// The effective look is snapshotted into job.look (and so into the plan hash): re-rendering the same job is identical,
// and a changed look is a new plan. Motion Studio applies format/background/motion; voice, presenter and finishing
// (caption preset, grade, music) are handed to the engine / presenter step unchanged.
import { z } from "zod";
import type { Job, Canvas } from "../../contracts/engine_v1/schema";
import type { Pack } from "../packs/types";
import { compileVariant, type Sliders } from "../packs/builder";
import { canvasFor, type Format } from "./formats";

export const Look = z.object({
  version: z.literal(1).default(1),
  format: z.enum(["9:16", "4:5", "1:1", "16:9"]).default("9:16"),
  your_video: z.object({ mode: z.enum(["none", "cutaways", "full"]).default("none"), clip: z.string().optional() }).default({ mode: "none" }),
  voice: z.object({ voice_id: z.string().optional(), provider: z.enum(["engine-clone", "kokoro", "elevenlabs-client-key", "own-recording"]).default("engine-clone") }).default({ provider: "engine-clone" }),
  presenter: z.object({ kind: z.enum(["none", "mascot", "illustrated-host", "own-photo", "realistic", "heygen-client-key"]).default("none"), asset: z.string().optional(), placement: z.enum(["corner", "intro", "pop-ins"]).default("corner") }).default({ kind: "none", placement: "corner" }),
  background: z.object({ texture: z.enum(["none", "paper", "grain", "grid", "dots"]).default("none"), lightness: z.number().min(-1).max(1).default(0) }).default({ texture: "none", lightness: 0 }),
  motion: z.object({ energy: z.number().min(0).max(1).default(0.5), detail: z.number().min(0).max(1).default(0.5) }).default({ energy: 0.5, detail: 0.5 }),
  finishing: z.object({ caption_preset: z.string().default("punch"), grade: z.string().optional(), music: z.string().optional(), sfx: z.enum(["off", "subtle", "full"]).default("subtle") }).default({ caption_preset: "punch", sfx: "subtle" }),
});
export type Look = z.infer<typeof Look>;

export type ResolvedLook = { look: Look; canvas: Canvas; pack: Pack; engine: { caption_preset: string; grade?: string; music?: string; sfx: string; voice: Look["voice"] }; presenter: Look["presenter"] };

export function resolveLook(job: Job, pack: Pack): ResolvedLook {
  const look = Look.parse(job.look ?? {});
  const sliders: Partial<Sliders> = { motion: look.motion.energy, detail: look.motion.detail, texture: look.background.texture, lightness: look.background.lightness };
  const neutral = look.motion.energy === 0.5 && look.motion.detail === 0.5 && look.background.texture === "none" && look.background.lightness === 0;
  return {
    look,
    canvas: canvasFor(look.format as Format, job.canvas.fps),
    pack: neutral ? pack : compileVariant(pack, sliders),
    engine: { caption_preset: look.finishing.caption_preset, grade: look.finishing.grade, music: look.finishing.music, sfx: look.finishing.sfx, voice: look.voice },
    presenter: look.presenter,
  };
}
