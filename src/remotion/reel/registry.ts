// Part registry: core parts + generated client-library parts (written by the builder pool into src/remotion/parts/library/
// and listed in library/index.ts, which the builder regenerates after a part is approved).
import type React from "react";
import { CORE_PARTS, type PartProps } from "../parts/core";
import { LIBRARY_PARTS } from "../parts/library";

export const PART_REGISTRY: Record<string, React.FC<PartProps<never>>> = { ...CORE_PARTS, ...LIBRARY_PARTS };
export const partNames = (): string[] => Object.keys(PART_REGISTRY);
