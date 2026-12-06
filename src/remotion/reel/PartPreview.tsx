// Renders one part alone inside a box (builder-pool test render and style previews), with the QA probe on.
import React from "react";
import { AbsoluteFill } from "remotion";
import type { Pack } from "../../packs/types";
import type { Box } from "../../plan/zones";
import { PART_REGISTRY } from "./registry";
import { QaProbe } from "./QaProbe";

export type PartPreviewProps = { part: string; props: Record<string, unknown>; pack: Pack; box: Box; seconds?: number };

export const PartPreview: React.FC<PartPreviewProps> = ({ part, props, pack, box }) => {
  const C = PART_REGISTRY[part];
  return (
    <AbsoluteFill data-beat-root style={{ background: pack.tokens.colors.bg }}>
      {C ? <C props={props as never} tokens={pack.tokens} motion={pack.motion} box={box} /> : null}
      <QaProbe beat={0} enabled />
    </AbsoluteFill>
  );
};
