// B1 spike beat 3: short real-3D beat (glossy UI objects, Ripping-promo class).
// Reuse: @remotion/three ThreeCanvas, @react-three/drei RoundedBox / Environment + Lightformer / ContactShadows, three MeshPhysicalMaterial.
import React, { useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { RoundedBox, Environment, Lightformer, ContactShadows, PerspectiveCamera } from "@react-three/drei";
import { KineticHeadline } from "../parts/KineticHeadline";
import { WordTime, wordFrame, bare } from "../../plan/words";
import { SPIKE_ZONES as Z } from "./zones";

const PALETTE = ["#7C5CFF", "#22C58B", "#FF7A59", "#2E9BFF", "#FFC23D", "#FF5FA2"];

const Camera: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const t = interpolate(frame, [0, durationInFrames], [0, 1]);
  const angle = -0.5 + t * 0.9;
  const r = interpolate(t, [0, 1], [8.6, 7.6], { easing: Easing.inOut(Easing.cubic) });
  const ref = useRef<THREE.PerspectiveCamera>(null);
  useLayoutEffect(() => {
    ref.current?.lookAt(0, 0.1, 0);
  }, [frame]);
  return <PerspectiveCamera ref={ref} makeDefault position={[Math.sin(angle) * r, 2.6 - t * 0.5, Math.cos(angle) * r]} fov={38} />;
};

const Agents: React.FC<{ start: number }> = ({ start }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <group>
      {PALETTE.map((col, i) => {
        const p = spring({ frame: frame - start - i * 3, fps, config: { damping: 12, stiffness: 140 } });
        const a = (i / PALETTE.length) * Math.PI * 2 + frame * 0.004;
        const s = Math.max(0.0001, p);
        return (
          <RoundedBox key={i} args={[1.1, 1.1, 1.1]} radius={0.28} smoothness={4} position={[Math.cos(a) * 3, 0.55 + Math.sin(frame / 18 + i) * 0.12, Math.sin(a) * 3]} rotation={[0.3, a + frame * 0.01, 0.1]} scale={s}>
            <meshPhysicalMaterial color={col} roughness={0.18} metalness={0.05} clearcoat={1} clearcoatRoughness={0.08} />
          </RoundedBox>
        );
      })}
      <mesh position={[0, 0.9, 0]}>
        <sphereGeometry args={[1.05, 64, 64]} />
        <meshPhysicalMaterial color="#CFC8FF" roughness={0.1} metalness={0.05} clearcoat={1} clearcoatRoughness={0.05} />
      </mesh>
    </group>
  );
};

/**
 * plateScale: resolution of the 3D layer relative to the frame (1 = native). The 3D plate is drawn at a lower
 * pixel ratio and upscaled by the compositor; text and UI stay live HTML at native resolution.
 * SwiftShader (CPU WebGL) cost scales with pixels, so 0.6 = ~2.8x fewer pixels.
 */
export const GlossyBeat3D: React.FC<{ words: WordTime[]; emphasis: string; shadows?: boolean; plateScale?: number; env?: boolean }> = ({ words, emphasis, shadows = true, plateScale = 0.6, env = true }) => {
  const { width, fps } = useVideoConfig();
  const dpr = (typeof window !== "undefined" ? window.devicePixelRatio : 1) * plateScale;
  // 3D draws only inside the content area (never under the caption band); fewer pixels also means faster CPU WebGL.
  const top = 560;
  const height = Z.content.y1 - top;
  const six = words.find((w) => bare(w.w) === "six");
  const start = six ? wordFrame(six.s, fps) : 6;
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #EEF0FF 0%, #F8F4FF 55%, #FFFFFF 100%)" }}>
      <ThreeCanvas width={width} height={height} style={{ position: "absolute", left: 0, top }} dpr={dpr} gl={{ antialias: true, preserveDrawingBuffer: true }}>
        <Camera />
        <ambientLight intensity={0.35} />
        <directionalLight position={[4, 8, 5]} intensity={1.6} />
        {env ? (
        <Environment resolution={128} frames={1}>
          <Lightformer intensity={2.2} position={[0, 5, -6]} scale={[10, 4, 1]} />
          <Lightformer intensity={1.2} position={[-6, 2, 2]} rotation-y={Math.PI / 2} scale={[6, 3, 1]} />
          <Lightformer intensity={1.0} color="#C9D4FF" position={[6, 1, 0]} rotation-y={-Math.PI / 2} scale={[6, 3, 1]} />
        </Environment>
        ) : null}
        <group position={[0, -0.6, 0]}>
          <Agents start={start} />
          {shadows ? <ContactShadows position={[0, -0.01, 0]} opacity={0.35} scale={14} blur={2.4} far={4} resolution={256} frames={1e9} /> : null}
        </group>
      </ThreeCanvas>
      <div style={{ position: "absolute", left: Z.content.x0, top: 280, width: Z.content.x1 - Z.content.x0 }}>
        <KineticHeadline
          words={words}
          emphasis={emphasis}
          maxWidth={860}
          style={{ font: "Inter", size: 96, weight: 800, color: "#14142B", letterSpacing: -2.5, entry: "pop", emphasis: { color: "#16B877" } }}
        />
      </div>
    </AbsoluteFill>
  );
};
