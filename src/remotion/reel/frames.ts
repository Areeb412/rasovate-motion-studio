// Pure helpers shared by the browser (composition) and Node (renderer, QA). No React imports here.
export const beatFrames = (b: { from: number; to: number }, fps: number) => {
  const start = Math.round(b.from * fps);
  return { start, duration: Math.max(1, Math.round(b.to * fps) - start) };
};

export const QA_TAG = "MSQA ";

export type ProbeText = { slot: string; text: string; x: number; y: number; w: number; h: number; fontPx: number; color: string; bg: string; opacity: number; wordStart?: number };
export type ProbeFrame = { beat: number; f: number; texts: ProbeText[] };
