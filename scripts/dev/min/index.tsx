import React from "react";
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame } from "remotion";

const Min: React.FC = () => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ background: "#2E5BFF", color: "white", fontSize: 120, justifyContent: "center", alignItems: "center" }}>frame {f}</AbsoluteFill>;
};

registerRoot(() => <Composition id="Min" component={Min} durationInFrames={30} fps={30} width={1080} height={1920} />);
