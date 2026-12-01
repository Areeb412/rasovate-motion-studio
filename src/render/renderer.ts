// The render layer sits behind one interface (rule 2). Remotion is the primary implementation;
// HyperFrames may be added after B7 for clients without a Remotion licence.
export type VideoRequest = {
  compositionId: string;
  inputProps?: Record<string, unknown>;
  outFile: string;
  /** 1 = final (1080x1920), 0.5 = draft half-scale */
  scale?: number;
  crf?: number;
  concurrency?: number;
  frameRange?: [number, number];
  onProgress?: (p: number) => void;
};

export type StillRequest = {
  compositionId: string;
  inputProps?: Record<string, unknown>;
  frame: number;
  outFile: string;
  scale?: number;
};

export type VideoResult = { outFile: string; frames: number; ms: number };

export interface Renderer {
  readonly name: string;
  prepare(): Promise<void>;
  renderVideo(req: VideoRequest): Promise<VideoResult>;
  renderStill(req: StillRequest): Promise<{ outFile: string; ms: number }>;
  close(): Promise<void>;
}
