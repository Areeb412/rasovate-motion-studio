// Spike-only safe zones for 1080x1920. From B2 on these come from contracts/engine_v1 (engine caption band + platform UI zones).
export const SPIKE_ZONES = {
  topBar: { y0: 0, y1: 220 },
  captionBand: { y0: 1340, y1: 1920 },
  rightRail: { x0: 950, x1: 1080 },
  content: { x0: 80, y0: 240, x1: 950, y1: 1320 },
};
