// Local OFL fonts only (no network at render). Loaded once per page before the first frame.
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";

export type FontSpec = { family: string; file: string; weight?: string; style?: "normal" | "italic" };

export const FONT_FILES: FontSpec[] = [
  { family: "Inter", file: "Inter-Var.ttf", weight: "100 900" },
  { family: "Inter", file: "Inter-Italic-Var.ttf", weight: "100 900", style: "italic" },
  { family: "Instrument Serif", file: "InstrumentSerif-Regular.ttf", weight: "400" },
  { family: "Instrument Serif", file: "InstrumentSerif-Italic.ttf", weight: "400", style: "italic" },
  { family: "Space Grotesk", file: "SpaceGrotesk-Var.ttf", weight: "300 700" },
  { family: "JetBrains Mono", file: "JetBrainsMono-Var.ttf", weight: "100 800" },
  { family: "Noto Sans", file: "NotoSans-Var.ttf", weight: "100 900" },
  { family: "Noto Sans Devanagari", file: "NotoSansDevanagari-Var.ttf", weight: "100 900" },
  { family: "Caveat", file: "Caveat-Var.ttf", weight: "400 700" },
  { family: "Fredoka", file: "Fredoka-Var.ttf", weight: "300 700" },
  { family: "Anton", file: "Anton-Regular.ttf", weight: "400" },
];

let started = false;

export function ensureFonts(): void {
  if (started || typeof document === "undefined") return;
  started = true;
  const handle = delayRender("load-local-fonts");
  Promise.all(
    FONT_FILES.map((f) =>
      new FontFace(f.family, `url(${staticFile(`fonts/${f.file}`)})`, {
        weight: f.weight ?? "400",
        style: f.style ?? "normal",
      })
        .load()
        .then((face) => {
          document.fonts.add(face);
        }),
    ),
  )
    .then(() => continueRender(handle))
    .catch((err) => cancelRender(err));
}
