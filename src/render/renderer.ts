// The render layer sits behind one interface (rule 2). Remotion is the primary implementation;
// HyperFrames may be added after B7 for clients without a Remotion licence.
export type VideoRequest = {
  compositionId: string;
  inputProps?: Record<string, unknown>;
  outFile: string;
  /**
   * "final": 30 fps, full size, CRF 18 (engine contract).
   * "draft": chat preview at 15 fps (half the frames, same timing), half size, CRF 23.
   * Measured in B1: render cost is per frame, not per pixel, so drafts drop frames rather than only resolution.
   */
  profile?: "final" | "draft";
  /** overrides the profile's scale */
  scale?: number;
  crf?: number;
  concurrency?: number;
  frameRange?: [number, number];
  onProgress?: (p: number) => void;
  /** browser console lines (used by the QA probe) */
  onLog?: (text: string) => void;
  /** force keyframes at these seconds (relative to the first rendered frame) so the file can be split losslessly */
  keyframesAt?: number[];
};

export type StillRequest = {
  compositionId: string;
  inputProps?: Record<string, unknown>;
  frame: number;
  outFile: string;
  scale?: number;
  onLog?: (text: string) => void;
};

export type VideoResult = { outFile: string; frames: number; ms: number };

export interface Renderer {
  readonly name: string;
  prepare(): Promise<void>;
  renderVideo(req: VideoRequest): Promise<VideoResult>;
  renderStill(req: StillRequest): Promise<{ outFile: string; ms: number }>;
  close(): Promise<void>;
}
