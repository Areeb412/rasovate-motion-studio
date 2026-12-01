// Word timing helpers. Word times always come from the engine (faster-whisper + onset snap).
export type WordTime = { w: string; s: number; e: number };

/** Frame at which a word must appear (rounded to nearest frame; QA tolerance is +-2 frames). */
export const wordFrame = (t: number, fps: number): number => Math.round(t * fps);

/** Words of a beat with times made relative to the beat start. */
export function beatWords(words: WordTime[], from: number, to: number): WordTime[] {
  return words
    .filter((w) => w.s >= from - 1e-6 && w.s < to - 1e-6)
    .map((w) => ({ w: w.w, s: +(w.s - from).toFixed(3), e: +(w.e - from).toFixed(3) }));
}

/**
 * Strip punctuation for matching. Keeps letters, combining marks (Devanagari matras/virama), digits, apostrophes, hyphens.
 * Replaced by the engine's shared Unicode tokeniser in B2 (contract), so both sides reject the same words.
 */
export const bare = (w: string): string => w.normalize("NFC").replace(/[^\p{L}\p{M}\p{N}'’-]/gu, "").toLowerCase();
