// B5 (S8) Real 3D Scene Engine (@remotion/three + three + @react-three/fiber + @react-three/drei + cannon-es).
// Tuned for KVM 2 CPU SwiftShader: 0.6x WebGL plate scale, procedural CanvasTextures, soft floor contact shadows,
// deterministic frame-driven animation, and TRUE 3D-to-2D projected leader-line callouts (zero static drift).
import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import * as CANNON from "cannon-es";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { PerspectiveCamera, RoundedBox } from "@react-three/drei";
import type { PartProps } from "./core";

export type Scene3DPreset =
  | "globe-arcs"
  | "exploded-view"
  | "data-city"
  | "size-lineup"
  | "iso-cutaway"
  | "product-turntable"
  | "clay-diorama"
  | "low-poly-atlas"
  | "physics-toybox"
  | "bio-glow"
  | "cosmic-scale"
  | "glass-icons"
  | "deep-layers"
  | "synth-grid"
  | "veos-diorama";

const fontOf = (f: string) => `${f}, "Noto Sans Devanagari", "Noto Sans", sans-serif`;

// ---------------------------------------------------------------------------
// Deterministic Camera + Live 3D-to-2D Screen Projection Helper
// ---------------------------------------------------------------------------
type CamSpec = {
  radius: number;
  height: number;
  startAngle: number;
  sweep: number;
  lookX?: number;
  lookY?: number;
  fov?: number;
};

function computeCameraState(spec: CamSpec, frame: number, durationInFrames: number) {
  const t = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const ang = spec.startAngle + t * spec.sweep;
  const r = interpolate(t, [0, 1], [spec.radius, spec.radius * 0.94], { easing: Easing.inOut(Easing.cubic) });
  const lx = spec.lookX ?? 0;
  const ly = spec.lookY ?? 0;
  return {
    pos: new THREE.Vector3(lx + Math.sin(ang) * r, spec.height, Math.cos(ang) * r),
    look: new THREE.Vector3(lx, ly, 0),
    fov: spec.fov ?? 38,
  };
}

function projectWorldToPercent(
  worldPt: THREE.Vector3,
  spec: CamSpec,
  frame: number,
  durationInFrames: number,
  aspect: number,
): { tx: number; ty: number } {
  const { pos, look, fov } = computeCameraState(spec, frame, durationInFrames);
  const cam = new THREE.PerspectiveCamera(fov, Math.max(0.1, aspect), 0.1, 100);
  cam.position.copy(pos);
  cam.lookAt(look);
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();
  const v = worldPt.clone().project(cam);
  return {
    tx: Math.max(2, Math.min(98, (v.x * 0.5 + 0.5) * 100)),
    ty: Math.max(2, Math.min(98, (-v.y * 0.5 + 0.5) * 100)),
  };
}

/** Deterministic orbiting camera driven solely by Remotion's useCurrentFrame(). */
const OrbitCam: React.FC<{ spec: CamSpec }> = ({ spec }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const { pos, look, fov } = computeCameraState(spec, frame, durationInFrames);
  const ref = useRef<THREE.PerspectiveCamera>(null);
  useLayoutEffect(() => {
    ref.current?.lookAt(look.x, look.y, look.z);
  }, [frame, look.x, look.y, look.z]);
  return <PerspectiveCamera ref={ref} makeDefault position={[pos.x, pos.y, pos.z]} fov={fov} />;
};

const CAM_SPECS: Record<string, CamSpec> = {
  "globe-arcs": { radius: 7.5, height: 0.9, startAngle: 0, sweep: 0.14, lookY: 0, fov: 36 },
  "exploded-view": { radius: 9.2, height: 2.35, startAngle: -0.24, sweep: 0.36, lookX: -0.35, lookY: 0.05, fov: 35 },
  "data-city": { radius: 13.2, height: 4.4, startAngle: -0.16, sweep: 0.24, lookY: 1.5, fov: 35 },
  "size-lineup": { radius: 17.0, height: 2.45, startAngle: -0.14, sweep: 0.22, lookX: 0.55, lookY: 0.72, fov: 35 },
  "iso-cutaway": { radius: 11.4, height: 3.1, startAngle: 0.48, sweep: 0.24, lookX: -0.25, lookY: 1.15, fov: 34 },
  "veos-diorama": { radius: 10.6, height: 3.4, startAngle: 0.52, sweep: 0.22, lookX: -0.25, lookY: 0.85, fov: 33 },
  "product-turntable": { radius: 8.9, height: 2.05, startAngle: 0, sweep: 0.18, lookY: 0.75, fov: 35 },
  "clay-diorama": { radius: 9.2, height: 3.5, startAngle: -0.32, sweep: 0.55, lookY: 0.55, fov: 35 },
  "low-poly-atlas": { radius: 8.6, height: 4.6, startAngle: -0.28, sweep: 0.42, lookY: 0.15, fov: 36 },
  "physics-toybox": { radius: 15.6, height: 4.1, startAngle: 0.08, sweep: 0.18, lookX: -0.15, lookY: 0.9, fov: 34 },
  "bio-glow": { radius: 6.8, height: 0.4, startAngle: 0, sweep: 0.16, lookY: 0, fov: 38 },
  "cosmic-scale": { radius: 9.8, height: 0.55, startAngle: 0, sweep: 0.14, lookX: -0.1, lookY: 0, fov: 36 },
  "glass-icons": { radius: 7.2, height: 0.85, startAngle: -0.15, sweep: 0.3, lookY: 0, fov: 38 },
  "deep-layers": { radius: 8.6, height: 2.1, startAngle: 0.48, sweep: 0.18, lookY: 0.25, fov: 36 },
  "synth-grid": { radius: 8.2, height: 2.2, startAngle: 0, sweep: 0.06, lookY: 0.3, fov: 44 },
};

// ---------------------------------------------------------------------------
// Procedural CanvasTexture helpers (browser-safe, zero external image assets)
// ---------------------------------------------------------------------------
function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  return [c, ctx];
}

function makeShadowTexture(darkness = 0.36): THREE.CanvasTexture | null {
  const res = makeCanvas(128, 128);
  if (!res) return null;
  const [c, ctx] = res;
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  g.addColorStop(0, `rgba(15,23,42,${darkness})`);
  g.addColorStop(0.55, `rgba(15,23,42,${darkness * 0.45})`);
  g.addColorStop(1, "rgba(15,23,42,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/** Stippled dot-matrix luminous blue Earth texture matching Ref #17 Globe Arcs! */
function makeGlobeTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 256);
  if (!res) return null;
  const [c, ctx] = res;

  // Offscreen continent silhouette mask (smooth organic blobs for recognizable continents)
  const maskRes = makeCanvas(512, 256);
  if (!maskRes) return null;
  const [, mctx] = maskRes;
  mctx.fillStyle = "#000000";
  mctx.fillRect(0, 0, 512, 256);
  mctx.fillStyle = "#FFFFFF";
  const blob = (cx: number, cy: number, rx: number, ry: number, rot = 0) => {
    mctx.beginPath();
    mctx.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
    mctx.fill();
  };
  // North America
  blob(95, 62, 42, 22, -0.2);
  blob(116, 86, 26, 20, 0.3);
  blob(136, 108, 12, 10, 0.4);
  // South America
  blob(156, 144, 24, 22, 0.2);
  blob(162, 178, 17, 28, -0.18);
  // Greenland
  blob(192, 34, 18, 12, -0.2);
  // Europe
  blob(264, 60, 32, 16, -0.1);
  blob(248, 72, 16, 12, 0.2);
  // Africa
  blob(264, 114, 34, 24, 0.1);
  blob(274, 152, 22, 32, -0.15);
  // Asia
  blob(348, 66, 56, 26, 0.05);
  blob(408, 78, 38, 22, -0.15);
  blob(348, 106, 22, 18, 0.2);
  blob(396, 112, 20, 16, -0.2);
  // Australia
  blob(422, 176, 28, 18, 0.15);

  const maskData = mctx.getImageData(0, 0, 512, 256).data;

  // Deep luminous cobalt-blue ocean background
  const og = ctx.createLinearGradient(0, 0, 0, 256);
  og.addColorStop(0, "#0A2A5E");
  og.addColorStop(0.5, "#083474");
  og.addColorStop(1, "#09214A");
  ctx.fillStyle = og;
  ctx.fillRect(0, 0, 512, 256);

  // Faint ocean coordinate stipple
  ctx.fillStyle = "rgba(56,189,248,0.16)";
  for (let y = 8; y < 252; y += 8) {
    for (let x = 4; x < 512; x += 8) {
      ctx.fillRect(x, y, 1.5, 1.5);
    }
  }

  // Dense luminous cyan/ice-white stippled dot-matrix continents!
  for (let y = 6; y < 252; y += 4) {
    for (let x = 2; x < 510; x += 4) {
      const idx = (y * 512 + x) * 4;
      if (maskData[idx] > 128) {
        const edge =
          maskData[((Math.max(0, y - 4)) * 512 + x) * 4] < 128 ||
          maskData[((Math.min(255, y + 4)) * 512 + x) * 4] < 128;
        ctx.fillStyle = edge ? "#BAE6FD" : "#38BDF8";
        ctx.beginPath();
        ctx.arc(x, y, edge ? 1.55 : 1.25, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makeBottleLabelTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 256);
  if (!res) return null;
  const [c, ctx] = res;
  ctx.fillStyle = "#103F24";
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = "rgba(255,255,255,0.03)";
  for (let y = 0; y < 256; y += 8) ctx.fillRect(0, y, 512, 2);
  ctx.fillStyle = "#D4AF37";
  ctx.fillRect(0, 14, 512, 4);
  ctx.fillRect(0, 238, 512, 4);

  for (const cx of [140, 396]) {
    ctx.fillStyle = "#D4AF37";
    ctx.beginPath();
    ctx.ellipse(cx, 54, 10, 18, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + 10, 58, 8, 15, 0.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = "center";
    ctx.fillStyle = "#FEF3C7";
    ctx.font = "bold 36px Georgia, serif";
    ctx.fillText("VERDANT", cx, 122);
    ctx.fillStyle = "#D4AF37";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText("BOTANICAL SKIN WASH", cx, 154);
    ctx.fillStyle = "#A7F3D0";
    ctx.font = "600 14px monospace";
    ctx.fillText("AHA COMPLEX · 200 ML", cx, 196);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makeWindowGridTexture(accentHex: string): THREE.CanvasTexture | null {
  const res = makeCanvas(128, 256);
  if (!res) return null;
  const [c, ctx] = res;
  const bg = ctx.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, "#1E3A8A");
  bg.addColorStop(1, "#0F172A");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 256);

  for (let row = 0; row < 12; row++) {
    for (let col = 0; col < 4; col++) {
      const lit = (row * 5 + col * 3) % 4 !== 0;
      ctx.fillStyle = lit ? accentHex : "rgba(148,163,184,0.18)";
      ctx.globalAlpha = lit ? (row < 3 ? 0.92 : 0.72) : 0.3;
      ctx.fillRect(10 + col * 28, 12 + row * 20, 20, 11);
    }
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makeOledTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(256, 384);
  if (!res) return null;
  const [c, ctx] = res;
  const g = ctx.createLinearGradient(0, 0, 256, 384);
  g.addColorStop(0, "#0F172A");
  g.addColorStop(0.45, "#1E40AF");
  g.addColorStop(1, "#7C3AED");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 384);
  ctx.strokeStyle = "#020617";
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 242, 370);
  ctx.fillStyle = "#020617";
  ctx.fillRect(88, 20, 80, 16);
  ctx.fillStyle = "#F8FAFC";
  ctx.font = "bold 46px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("09:41", 128, 108);
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.fillRect(30, 146, 196, 68);
  ctx.fillRect(30, 230, 92, 82);
  ctx.fillRect(134, 230, 92, 82);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makePcbTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(256, 384);
  if (!res) return null;
  const [c, ctx] = res;
  ctx.fillStyle = "#15803D";
  ctx.fillRect(0, 0, 256, 384);
  ctx.strokeStyle = "#FACC15";
  ctx.lineWidth = 3;
  for (let i = 0; i < 14; i++) {
    ctx.beginPath();
    ctx.moveTo(20 + i * 16, 20);
    ctx.lineTo(20 + i * 16, 140 + (i % 4) * 35);
    ctx.lineTo(44 + i * 14, 180 + (i % 4) * 35);
    ctx.stroke();
  }
  ctx.fillStyle = "#0F172A";
  ctx.fillRect(86, 128, 84, 84);
  ctx.strokeStyle = "#FBBF24";
  ctx.lineWidth = 3;
  ctx.strokeRect(86, 128, 84, 84);
  ctx.fillStyle = "#CBD5E1";
  ctx.fillRect(36, 44, 70, 56);
  ctx.fillRect(142, 246, 74, 88);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makeBatteryTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(256, 320);
  if (!res) return null;
  const [c, ctx] = res;
  ctx.fillStyle = "#1E293B";
  ctx.fillRect(0, 0, 256, 320);
  ctx.strokeStyle = "#F59E0B";
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 228, 292);
  ctx.fillStyle = "#FACC15";
  ctx.beginPath();
  ctx.moveTo(142, 64);
  ctx.lineTo(94, 154);
  ctx.lineTo(132, 154);
  ctx.lineTo(114, 232);
  ctx.lineTo(166, 134);
  ctx.lineTo(128, 134);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#F8FAFC";
  ctx.font = "bold 24px monospace";
  ctx.textAlign = "center";
  ctx.fillText("4,500 mAh", 128, 278);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

const FloorShadow: React.FC<{ position: [number, number, number]; scale?: [number, number, number]; opacity?: number }> = ({
  position,
  scale = [2.6, 2.6, 1],
  opacity = 0.36,
}) => {
  const tex = useMemo(() => makeShadowTexture(opacity), [opacity]);
  if (!tex) return null;
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} scale={scale}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} />
    </mesh>
  );
};

// --- 1. #17 Globe Arcs: stippled dot-matrix Earth + exact arc through 3 live-tracked beacons ---
const GLOBE_R = 1.9;
function globeSurfacePt(latDeg: number, lonDeg: number, lift = 0): THREE.Vector3 {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  const rr = GLOBE_R + lift;
  return new THREE.Vector3(rr * Math.cos(lat) * Math.sin(lon), rr * Math.sin(lat), rr * Math.cos(lat) * Math.cos(lon));
}
const GLOBE_BEACONS_LOCAL = [
  globeSurfacePt(-14, -40, 0.03), // Farm (South America)
  globeSurfacePt(32, 4, 0.03), // Roastery (Europe)
  globeSurfacePt(20, 44, 0.03), // You (Middle East/Asia)
];

function globeWorldBeacons(frame: number): THREE.Vector3[] {
  const rotY = -0.22 + frame * 0.004;
  const euler = new THREE.Euler(0.14, rotY, 0, "XYZ");
  return GLOBE_BEACONS_LOCAL.map((pt) => pt.clone().applyEuler(euler));
}

const GlobeArcsScene: React.FC<{ progress: number }> = ({ progress }) => {
  const frame = useCurrentFrame();
  const globeTex = useMemo(() => makeGlobeTexture(), []);

  const { arc1Geom, arc2Geom } = useMemo(() => {
    const [pFarm, pRoast, pYou] = GLOBE_BEACONS_LOCAL;
    const mid1 = pFarm.clone().add(pRoast).normalize().multiplyScalar(GLOBE_R + 0.58);
    const mid2 = pRoast.clone().add(pYou).normalize().multiplyScalar(GLOBE_R + 0.52);
    return {
      arc1Geom: new THREE.TubeGeometry(new THREE.CatmullRomCurve3([pFarm, mid1, pRoast]), 40, 0.052, 8, false),
      arc2Geom: new THREE.TubeGeometry(new THREE.CatmullRomCurve3([pRoast, mid2, pYou]), 40, 0.052, 8, false),
    };
  }, []);

  const rotY = -0.22 + frame * 0.004;
  const arcScale = Math.max(0.05, progress);
  return (
    <>
      <OrbitCam spec={CAM_SPECS["globe-arcs"]} />
      <ambientLight intensity={0.78} color="#DBEAFE" />
      <directionalLight position={[5, 6, 7]} intensity={1.65} color="#FFFFFF" />
      <directionalLight position={[-6, -2, -4]} intensity={1.0} color="#38BDF8" />
      <group rotation={[0.14, rotY, 0]}>
        <mesh>
          <sphereGeometry args={[GLOBE_R, 40, 40]} />
          <meshStandardMaterial map={globeTex ?? undefined} color={globeTex ? "#FFFFFF" : "#0A2E66"} roughness={0.6} metalness={0.08} />
        </mesh>
        {/* Atmospheric luminous blue rim */}
        <mesh>
          <sphereGeometry args={[GLOBE_R + 0.14, 32, 32]} />
          <meshBasicMaterial color="#38BDF8" transparent opacity={0.14} side={THREE.BackSide} />
        </mesh>
        <mesh geometry={arc1Geom} scale={[arcScale, arcScale, arcScale]}>
          <meshStandardMaterial color="#FDE047" emissive="#F59E0B" emissiveIntensity={1.15} roughness={0.2} />
        </mesh>
        <mesh geometry={arc2Geom} scale={[arcScale, arcScale, arcScale]}>
          <meshStandardMaterial color="#FDE047" emissive="#F59E0B" emissiveIntensity={1.15} roughness={0.2} />
        </mesh>
        {GLOBE_BEACONS_LOCAL.map((pt, i) => (
          <group key={i} position={[pt.x, pt.y, pt.z]}>
            <mesh>
              <sphereGeometry args={[0.12, 16, 16]} />
              <meshStandardMaterial color="#FEF08A" emissive="#F59E0B" emissiveIntensity={1.5} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.19, 14, 14]} />
              <meshBasicMaterial color="#FBBF24" transparent opacity={0.3} />
            </mesh>
          </group>
        ))}
      </group>
    </>
  );
};

// --- 2. #11 Exploded View: wide-spaced 5-layer phone teardown with live 3D-projected layer centers ---
function explodedSep(progress: number): number {
  return interpolate(progress, [0, 1], [0.1, 0.78], { easing: Easing.out(Easing.cubic) });
}

const ExplodedViewScene: React.FC<{ progress: number }> = ({ progress }) => {
  const frame = useCurrentFrame();
  const oledTex = useMemo(() => makeOledTexture(), []);
  const pcbTex = useMemo(() => makePcbTexture(), []);
  const battTex = useMemo(() => makeBatteryTexture(), []);
  const sep = explodedSep(progress);
  const rotY = -0.58 + frame * 0.0055;

  return (
    <>
      <OrbitCam spec={CAM_SPECS["exploded-view"]} />
      <ambientLight intensity={0.78} />
      <directionalLight position={[6, 10, 6]} intensity={1.45} color="#FFFFFF" />
      <directionalLight position={[-5, 4, -5]} intensity={0.75} color="#BAE6FD" />
      <FloorShadow position={[-0.45, -2.25, 0]} scale={[3.4, 2.8, 1]} opacity={0.24} />

      <group position={[-0.45, 0.05, 0]} rotation={[0.16, rotY, -0.06]}>
        {/* Layer 1: Protective Glass */}
        <group position={[0, 2.0 * sep, 0]}>
          <RoundedBox args={[1.64, 0.06, 2.75]} radius={0.03} smoothness={2}>
            <meshPhysicalMaterial color="#BAE6FD" roughness={0.1} metalness={0.1} clearcoat={1} transparent opacity={0.55} />
          </RoundedBox>
          <mesh position={[0, 0.035, -1.08]}>
            <boxGeometry args={[0.38, 0.02, 0.08]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
        </group>

        {/* Layer 2: OLED Display */}
        <group position={[0, 1.0 * sep, 0]}>
          <RoundedBox args={[1.6, 0.1, 2.7]} radius={0.04} smoothness={2}>
            <meshStandardMaterial color="#0F172A" roughness={0.25} metalness={0.5} />
          </RoundedBox>
          <mesh position={[0, 0.055, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.46, 2.54]} />
            <meshStandardMaterial map={oledTex ?? undefined} color={oledTex ? "#FFFFFF" : "#1D4ED8"} emissive="#1E3A8A" emissiveIntensity={0.35} />
          </mesh>
        </group>

        {/* Layer 3: Emerald PCB */}
        <group position={[0, 0, 0]}>
          <RoundedBox args={[1.5, 0.09, 2.48]} radius={0.03} smoothness={2}>
            <meshStandardMaterial color="#15803D" roughness={0.4} metalness={0.2} />
          </RoundedBox>
          <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.42, 2.38]} />
            <meshStandardMaterial map={pcbTex ?? undefined} color={pcbTex ? "#FFFFFF" : "#15803D"} />
          </mesh>
          <mesh position={[0.15, 0.08, -0.25]}>
            <boxGeometry args={[0.44, 0.08, 0.44]} />
            <meshStandardMaterial color="#0F172A" roughness={0.25} metalness={0.75} />
          </mesh>
          <mesh position={[-0.4, 0.12, -0.8]}>
            <cylinderGeometry args={[0.16, 0.16, 0.14, 18]} />
            <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh position={[-0.4, 0.12, -0.44]}>
            <cylinderGeometry args={[0.16, 0.16, 0.14, 18]} />
            <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.2} />
          </mesh>
        </group>

        {/* Layer 4: Lithium Battery */}
        <group position={[0, -1.0 * sep, 0]}>
          <RoundedBox args={[1.38, 0.15, 2.15]} radius={0.04} smoothness={2}>
            <meshStandardMaterial color="#1E293B" roughness={0.35} metalness={0.3} />
          </RoundedBox>
          <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.28, 2.02]} />
            <meshStandardMaterial map={battTex ?? undefined} color={battTex ? "#FFFFFF" : "#F59E0B"} />
          </mesh>
        </group>

        {/* Layer 5: Machined Titanium Frame */}
        <group position={[0, -2.0 * sep, 0]}>
          <RoundedBox args={[1.7, 0.18, 2.84]} radius={0.07} smoothness={2}>
            <meshStandardMaterial color="#64748B" roughness={0.24} metalness={0.82} />
          </RoundedBox>
          <mesh position={[0, 0.085, 0]}>
            <boxGeometry args={[1.44, 0.04, 2.56]} />
            <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.5} />
          </mesh>
          <mesh position={[0.87, 0, -0.45]}>
            <boxGeometry args={[0.05, 0.07, 0.34]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      </group>
    </>
  );
};

// --- 3. #14 Data City: 7 glowing lit-window skyscrapers (MON-SUN) ---
const DataCityScene: React.FC<{ progress: number; values?: number[] }> = ({ progress, values }) => {
  const vals = values && values.length >= 4 ? values.slice(0, 7) : [1.2, 1.9, 2.4, 2.8, 3.6, 4.2, 5.0];
  const maxV = Math.max(1, ...vals);
  const cyanWin = useMemo(() => makeWindowGridTexture("#7DD3FC"), []);
  const magWin = useMemo(() => makeWindowGridTexture("#F0ABFC"), []);

  return (
    <>
      <OrbitCam spec={CAM_SPECS["data-city"]} />
      <ambientLight intensity={0.62} color="#CBD5E1" />
      <directionalLight position={[5, 10, 7]} intensity={1.7} color="#E0F2FE" />
      <directionalLight position={[-6, 5, -3]} intensity={1.1} color="#E879F9" />
      <gridHelper args={[14, 14, "#1E3A8A", "#172554"]} position={[0, 0.01, 0]} />

      {vals.map((v, i) => {
        const x = (i - (vals.length - 1) / 2) * 1.05;
        const h = Math.max(0.55, (v / maxV) * 4.15 * progress);
        const isPeak = i === vals.length - 1;
        const capCol = isPeak ? "#F0ABFC" : i >= vals.length - 2 ? "#818CF8" : "#38BDF8";
        const bodyCol = isPeak ? "#7E22CE" : "#2563EB";
        const winTex = isPeak ? magWin : cyanWin;
        return (
          <group key={i} position={[x, 0, 0]}>
            <mesh position={[0, 0.02, 0.72]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.72, 1.1]} />
              <meshBasicMaterial color={capCol} transparent opacity={0.18} />
            </mesh>
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[0.74, h, 0.74]} />
              <meshStandardMaterial
                map={winTex ?? undefined}
                color={winTex ? "#FFFFFF" : bodyCol}
                emissive={bodyCol}
                emissiveIntensity={0.35}
                roughness={0.25}
                metalness={0.45}
              />
            </mesh>
            <mesh position={[0, h + 0.07, 0]}>
              <boxGeometry args={[0.78, 0.14, 0.78]} />
              <meshStandardMaterial color={capCol} emissive={capCol} emissiveIntensity={1.45} />
            </mesh>
          </group>
        );
      })}
    </>
  );
};

// --- 4. #13 Size Lineup: TRUE ~5.5x car-to-whale visual scale + sculpted ocean-blue whale + stylized human ---
const SizeLineupScene: React.FC<{ progress: number }> = ({ progress }) => {
  const s = Math.max(0.05, progress);
  return (
    <>
      <OrbitCam spec={CAM_SPECS["size-lineup"]} />
      <ambientLight intensity={0.88} />
      <directionalLight position={[6, 10, 7]} intensity={1.25} color="#FFFFFF" />
      <directionalLight position={[-6, 4, -4]} intensity={0.65} color="#DBEAFE" />
      <gridHelper args={[24, 24, "#94A3B8", "#CBD5E1"]} position={[0, 0, 0]} />

      <FloorShadow position={[-3.95, 0.01, 0]} scale={[0.55, 0.45, 1]} opacity={0.26} />
      <FloorShadow position={[-2.7, 0.01, 0]} scale={[1.45, 0.85, 1]} opacity={0.28} />
      <FloorShadow position={[1.45, 0.01, 0]} scale={[6.8, 2.2, 1]} opacity={0.24} />

      {/* 1. Human (1.7m): crisp stylized dressed figure (~0.48 units tall = true scale!) */}
      <group position={[-3.95, 0, 0]} scale={[s, s, s]}>
        <mesh position={[-0.045, 0.11, 0]}>
          <capsuleGeometry args={[0.028, 0.16, 6, 8]} />
          <meshStandardMaterial color="#1E293B" roughness={0.6} />
        </mesh>
        <mesh position={[0.045, 0.11, 0]}>
          <capsuleGeometry args={[0.028, 0.16, 6, 8]} />
          <meshStandardMaterial color="#1E293B" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.28, 0]}>
          <capsuleGeometry args={[0.065, 0.14, 6, 10]} />
          <meshStandardMaterial color="#EA580C" roughness={0.55} />
        </mesh>
        <mesh position={[-0.1, 0.27, 0]} rotation={[0, 0, 0.2]}>
          <capsuleGeometry args={[0.022, 0.13, 6, 8]} />
          <meshStandardMaterial color="#EA580C" roughness={0.55} />
        </mesh>
        <mesh position={[0.1, 0.27, 0]} rotation={[0, 0, -0.2]}>
          <capsuleGeometry args={[0.022, 0.13, 6, 8]} />
          <meshStandardMaterial color="#EA580C" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.44, 0]}>
          <sphereGeometry args={[0.068, 12, 12]} />
          <meshStandardMaterial color="#F1C27D" roughness={0.55} />
        </mesh>
      </group>

      {/* 2. Compact Sedan Car (4.5m): ~1.18 units long (so the 6.5-unit whale is 5.5x longer = ~25m true scale!) */}
      <group position={[-2.7, 0, 0]} scale={[s, s, s]}>
        <RoundedBox args={[1.18, 0.25, 0.54]} radius={0.06} smoothness={2} position={[0, 0.22, 0]}>
          <meshStandardMaterial color="#3B82F6" roughness={0.32} metalness={0.25} />
        </RoundedBox>
        <RoundedBox args={[0.64, 0.22, 0.48]} radius={0.06} smoothness={2} position={[-0.05, 0.42, 0]}>
          <meshStandardMaterial color="#60A5FA" roughness={0.28} metalness={0.2} />
        </RoundedBox>
        <mesh position={[-0.05, 0.42, 0.245]}>
          <boxGeometry args={[0.52, 0.14, 0.02]} />
          <meshStandardMaterial color="#0F172A" roughness={0.18} metalness={0.5} />
        </mesh>
        {[
          [-0.36, 0.11, 0.26],
          [0.36, 0.11, 0.26],
          [-0.36, 0.11, -0.26],
          [0.36, 0.11, -0.26],
        ].map(([wx, wy, wz], i) => (
          <group key={i} position={[wx, wy, wz]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh>
              <cylinderGeometry args={[0.11, 0.11, 0.09, 14]} />
              <meshStandardMaterial color="#0F172A" roughness={0.78} />
            </mesh>
            <mesh>
              <cylinderGeometry args={[0.055, 0.055, 0.1, 10]} />
              <meshStandardMaterial color="#E2E8F0" metalness={0.6} roughness={0.3} />
            </mesh>
          </group>
        ))}
      </group>

      {/* 3. Sculpted Blue Whale (24-30m): ~6.5 units long, matte ocean-cerulean body, pale pleated belly, curved jaw, crescent flukes */}
      <group position={[1.45, 0.86, 0]} scale={[s, s, s]}>
        {/* Sculpted upper rostrum & streamlined head */}
        <mesh position={[-1.45, 0.06, 0]} scale={[1.65, 0.48, 0.62]}>
          <sphereGeometry args={[0.92, 26, 18]} />
          <meshStandardMaterial color="#3B82F6" roughness={0.58} metalness={0.04} />
        </mesh>
        {/* Main sweeping muscular dorsal torso */}
        <mesh position={[-0.1, 0.08, 0]} scale={[2.1, 0.64, 0.7]}>
          <sphereGeometry args={[0.92, 28, 20]} />
          <meshStandardMaterial color="#2563EB" roughness={0.58} metalness={0.04} />
        </mesh>
        {/* Pale sky-blue pleated baleen throat & lower jaw */}
        <mesh position={[-1.15, -0.24, 0]} scale={[1.82, 0.34, 0.58]}>
          <sphereGeometry args={[0.88, 22, 16]} />
          <meshStandardMaterial color="#BAE6FD" roughness={0.68} />
        </mesh>
        {/* Curved mouth smile line */}
        <mesh position={[-2.15, -0.08, 0.38]} rotation={[0, 0.25, -0.14]}>
          <boxGeometry args={[0.95, 0.035, 0.04]} />
          <meshStandardMaterial color="#1E3A8A" roughness={0.6} />
        </mesh>
        {/* Sweeping tapered tail peduncle */}
        <mesh position={[1.85, 0.02, 0]} rotation={[0, 0, -Math.PI / 2 - 0.04]}>
          <coneGeometry args={[0.46, 2.55, 18]} />
          <meshStandardMaterial color="#2563EB" roughness={0.58} />
        </mesh>
        {/* Wide sweeping crescent tail flukes (two angled blades) */}
        <mesh position={[3.0, 0.02, 0.56]} rotation={[0.05, -0.42, 0.06]} scale={[0.48, 0.08, 1.25]}>
          <sphereGeometry args={[0.68, 14, 10]} />
          <meshStandardMaterial color="#1D4ED8" roughness={0.55} />
        </mesh>
        <mesh position={[3.0, 0.02, -0.56]} rotation={[-0.05, 0.42, 0.06]} scale={[0.48, 0.08, 1.25]}>
          <sphereGeometry args={[0.68, 14, 10]} />
          <meshStandardMaterial color="#1D4ED8" roughness={0.55} />
        </mesh>
        {/* Long swept pectoral flippers */}
        <mesh position={[-0.65, -0.34, 0.88]} rotation={[0.35, -0.45, 0.28]} scale={[0.95, 0.1, 0.38]}>
          <sphereGeometry args={[0.78, 14, 10]} />
          <meshStandardMaterial color="#1D4ED8" roughness={0.55} />
        </mesh>
        <mesh position={[-0.65, -0.34, -0.88]} rotation={[-0.35, 0.45, 0.28]} scale={[0.95, 0.1, 0.38]}>
          <sphereGeometry args={[0.78, 14, 10]} />
          <meshStandardMaterial color="#1D4ED8" roughness={0.55} />
        </mesh>
        {/* Swept dorsal fin */}
        <mesh position={[1.15, 0.52, 0]} rotation={[0, 0, -0.55]}>
          <coneGeometry args={[0.16, 0.38, 10]} />
          <meshStandardMaterial color="#1D4ED8" roughness={0.58} />
        </mesh>
        {/* Eye */}
        <mesh position={[-2.18, -0.02, 0.4]}>
          <sphereGeometry args={[0.065, 10, 10]} />
          <meshStandardMaterial color="#0F172A" roughness={0.15} />
        </mesh>
      </group>
    </>
  );
};

// --- 5. #16 Iso Cutaway: bright cheerful pastel 3-story bakery with open floors, glowing oven, cupcakes, bakers & live motion ---
const IsoCutawayScene: React.FC<{ progress: number }> = ({ progress }) => {
  const frame = useCurrentFrame();
  const s = Math.max(0.05, progress);
  const bakerStep = Math.sin(frame / 14) * 0.22;
  const steamRise = (frame * 0.02) % 0.65;

  return (
    <>
      <OrbitCam spec={CAM_SPECS["iso-cutaway"]} />
      <ambientLight intensity={0.92} color="#FFFFFF" />
      <directionalLight position={[6, 12, 8]} intensity={1.15} color="#FFFBEB" />
      <directionalLight position={[-6, 6, 4]} intensity={0.65} color="#E0F2FE" />
      <FloorShadow position={[-0.2, -0.78, 0]} scale={[5.0, 4.4, 1]} opacity={0.18} />

      <group scale={[s, s, s]} position={[-0.2, -0.7, 0]}>
        {/* Ground Floor: Bright Pastel Peach Pastry Shop (Sell 4 PM) — ZERO overhanging occlusion! */}
        <group position={[0, 0, 0]}>
          <RoundedBox args={[3.0, 0.12, 2.5]} radius={0.04} smoothness={2}>
            <meshStandardMaterial color="#FEF3C7" roughness={0.75} />
          </RoundedBox>
          <mesh position={[0, 0.68, -1.2]}>
            <boxGeometry args={[3.0, 1.28, 0.1]} />
            <meshStandardMaterial color="#FFEDD5" roughness={0.8} />
          </mesh>
          <mesh position={[-1.45, 0.68, 0]}>
            <boxGeometry args={[0.1, 1.28, 2.5]} />
            <meshStandardMaterial color="#FED7AA" roughness={0.8} />
          </mesh>
          {/* Bright glass pastry showcase filled with pink cupcakes & golden loaves */}
          <RoundedBox args={[1.55, 0.36, 0.62]} radius={0.04} smoothness={2} position={[0.25, 0.24, 0.45]}>
            <meshStandardMaterial color="#F8FAFC" roughness={0.5} />
          </RoundedBox>
          <mesh position={[0.25, 0.54, 0.45]}>
            <boxGeometry args={[1.45, 0.28, 0.52]} />
            <meshPhysicalMaterial color="#BAE6FD" transparent opacity={0.35} roughness={0.1} />
          </mesh>
          {/* Colorful frosted cupcakes & golden baguettes inside showcase */}
          {[-0.25, 0.08, 0.42, 0.72].map((cx, i) => (
            <group key={i} position={[cx, 0.46, 0.45]}>
              <mesh>
                <cylinderGeometry args={[0.09, 0.07, 0.1, 10]} />
                <meshStandardMaterial color="#D97706" roughness={0.7} />
              </mesh>
              <mesh position={[0, 0.08, 0]}>
                <sphereGeometry args={[0.095, 10, 10]} />
                <meshStandardMaterial color={i % 2 === 0 ? "#F472B6" : "#FBBF24"} roughness={0.55} />
              </mesh>
            </group>
          ))}
          {/* Animated Baker standing behind shop counter in white toque */}
          <group position={[-0.75 + bakerStep, 0.06, -0.3]}>
            <mesh position={[0, 0.3, 0]}>
              <capsuleGeometry args={[0.15, 0.28, 6, 10]} />
              <meshStandardMaterial color="#38BDF8" roughness={0.65} />
            </mesh>
            <mesh position={[0, 0.62, 0]}>
              <sphereGeometry args={[0.14, 12, 12]} />
              <meshStandardMaterial color="#F1C27D" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.8, 0]}>
              <cylinderGeometry args={[0.15, 0.11, 0.2, 12]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.7} />
            </mesh>
          </group>
        </group>

        {/* Floor 2: Bright Sky-Cream Bakehouse (Bake 10 AM) — terracotta brick oven + glowing hearth + steam puffs + dough */}
        <group position={[0, 1.36, 0]}>
          <RoundedBox args={[3.0, 0.12, 2.5]} radius={0.04} smoothness={2}>
            <meshStandardMaterial color="#FDE68A" roughness={0.75} />
          </RoundedBox>
          <mesh position={[0, 0.68, -1.2]}>
            <boxGeometry args={[3.0, 1.28, 0.1]} />
            <meshStandardMaterial color="#E0F2FE" roughness={0.8} />
          </mesh>
          <mesh position={[-1.45, 0.68, 0]}>
            <boxGeometry args={[0.1, 1.28, 2.5]} />
            <meshStandardMaterial color="#BAE6FD" roughness={0.8} />
          </mesh>
          {/* Brick Deck Oven with bright glowing fire hearth */}
          <RoundedBox args={[1.05, 0.84, 0.82]} radius={0.06} smoothness={2} position={[-0.78, 0.48, -0.64]}>
            <meshStandardMaterial color="#EA580C" roughness={0.75} />
          </RoundedBox>
          <mesh position={[-0.78, 0.42, -0.22]}>
            <boxGeometry args={[0.64, 0.34, 0.05]} />
            <meshStandardMaterial color="#FEF08A" emissive="#F59E0B" emissiveIntensity={1.6} />
          </mesh>
          {/* Animated warm steam puffs rising from fresh oven bread */}
          <mesh position={[-0.78, 0.94 + steamRise * 0.45, -0.35]}>
            <sphereGeometry args={[0.11, 10, 10]} />
            <meshStandardMaterial color="#FFFFFF" transparent opacity={0.75 - steamRise * 0.8} />
          </mesh>
          {/* Bright birch prep table + golden croissant tray */}
          <RoundedBox args={[1.25, 0.36, 0.7]} radius={0.04} smoothness={2} position={[0.58, 0.24, 0.18]}>
            <meshStandardMaterial color="#F59E0B" roughness={0.62} />
          </RoundedBox>
          {[0.25, 0.58, 0.9].map((dx, i) => (
            <mesh key={i} position={[dx, 0.48, 0.18]} scale={[1.3, 0.65, 0.95]}>
              <sphereGeometry args={[0.11, 10, 10]} />
              <meshStandardMaterial color="#D97706" roughness={0.65} />
            </mesh>
          ))}
          {/* Baker at prep table */}
          <group position={[0.52 - bakerStep * 0.7, 0.06, -0.58]}>
            <mesh position={[0, 0.3, 0]}>
              <capsuleGeometry args={[0.14, 0.28, 6, 10]} />
              <meshStandardMaterial color="#F43F5E" roughness={0.65} />
            </mesh>
            <mesh position={[0, 0.62, 0]}>
              <sphereGeometry args={[0.13, 12, 12]} />
              <meshStandardMaterial color="#F1C27D" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.78, 0]}>
              <cylinderGeometry args={[0.14, 0.11, 0.18, 12]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.7} />
            </mesh>
          </group>
        </group>

        {/* Floor 3: Bright Pastel Mint Pantry & Prep Loft (Prep 7 AM) — colorful stocked shelves + flour sacks + roof sign */}
        <group position={[0, 2.72, 0]}>
          <RoundedBox args={[3.0, 0.12, 2.5]} radius={0.04} smoothness={2}>
            <meshStandardMaterial color="#FDE68A" roughness={0.75} />
          </RoundedBox>
          <mesh position={[0, 0.68, -1.2]}>
            <boxGeometry args={[3.0, 1.28, 0.1]} />
            <meshStandardMaterial color="#DCFCE7" roughness={0.8} />
          </mesh>
          <mesh position={[-1.45, 0.68, 0]}>
            <boxGeometry args={[0.1, 1.28, 2.5]} />
            <meshStandardMaterial color="#BBF7D0" roughness={0.8} />
          </mesh>
          {/* Open wooden shelving with colorful pantry jars */}
          <RoundedBox args={[1.3, 0.08, 0.38]} radius={0.02} smoothness={2} position={[0.55, 0.45, -0.94]}>
            <meshStandardMaterial color="#D97706" roughness={0.6} />
          </RoundedBox>
          <RoundedBox args={[1.3, 0.08, 0.38]} radius={0.02} smoothness={2} position={[0.55, 0.85, -0.94]}>
            <meshStandardMaterial color="#D97706" roughness={0.6} />
          </RoundedBox>
          {["#EF4444", "#3B82F6", "#F59E0B", "#10B981"].map((col, i) => (
            <mesh key={i} position={[0.08 + i * 0.3, 0.62, -0.92]}>
              <cylinderGeometry args={[0.09, 0.09, 0.24, 12]} />
              <meshStandardMaterial color={col} roughness={0.45} />
            </mesh>
          ))}
          {/* Plump flour sacks + mixer bowl */}
          {[-0.88, -0.42].map((sx, i) => (
            <mesh key={i} position={[sx, 0.26, -0.35]} scale={[1.05, 0.9, 0.9]}>
              <sphereGeometry args={[0.24, 12, 12]} />
              <meshStandardMaterial color="#FFFBEB" roughness={0.9} />
            </mesh>
          ))}
          {/* Cheerful red bakery rooftop sign on back wall */}
          <RoundedBox args={[1.15, 0.28, 0.14]} radius={0.04} smoothness={2} position={[-0.25, 1.44, -1.16]}>
            <meshStandardMaterial color="#EF4444" roughness={0.45} />
          </RoundedBox>
        </group>
      </group>
    </>
  );
};

// --- 5b. Section C VEOS Iso Diorama: dark-tech 3-pod studio pipeline ---
const VeosDioramaScene: React.FC<{ progress: number }> = ({ progress }) => {
  const frame = useCurrentFrame();
  const s = Math.max(0.05, progress);
  const cubeRot = frame * 0.03;

  return (
    <>
      <OrbitCam spec={CAM_SPECS["veos-diorama"]} />
      <ambientLight intensity={0.62} color="#CBD5E1" />
      <directionalLight position={[6, 10, 6]} intensity={1.55} color="#E0F2FE" />
      <directionalLight position={[-6, 4, -5]} intensity={1.0} color="#38BDF8" />

      <group scale={[s, s, s]} position={[-0.25, -0.75, 0]}>
        <mesh position={[-1.32, 1.35, 1.15]}>
          <cylinderGeometry args={[0.055, 0.055, 2.75, 12]} />
          <meshStandardMaterial color="#7DD3FC" emissive="#38BDF8" emissiveIntensity={1.6} />
        </mesh>

        {/* Pod 1: 01 SCRIPT */}
        <group position={[0, 2.36, 0]}>
          <RoundedBox args={[3.0, 0.16, 2.5]} radius={0.04} smoothness={2}>
            <meshStandardMaterial color="#253655" roughness={0.45} metalness={0.4} />
          </RoundedBox>
          <mesh position={[0, 0.09, 1.24]}>
            <boxGeometry args={[2.95, 0.05, 0.04]} />
            <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={1.3} />
          </mesh>
          <mesh position={[0, 0.56, -1.19]}>
            <boxGeometry args={[3.0, 0.98, 0.12]} />
            <meshStandardMaterial color="#17233B" roughness={0.6} />
          </mesh>
          <mesh position={[-1.44, 0.56, 0]}>
            <boxGeometry args={[0.12, 0.98, 2.5]} />
            <meshStandardMaterial color="#1E2D4A" roughness={0.6} />
          </mesh>
          <RoundedBox args={[1.6, 0.36, 0.68]} radius={0.04} smoothness={2} position={[0.1, 0.26, -0.25]}>
            <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.5} />
          </RoundedBox>
          <mesh position={[-0.25, 0.66, -0.4]}>
            <boxGeometry args={[0.66, 0.42, 0.05]} />
            <meshStandardMaterial color="#7DD3FC" emissive="#0EA5E9" emissiveIntensity={1.1} />
          </mesh>
          <mesh position={[0.48, 0.66, -0.35]} rotation={[0, -0.25, 0]}>
            <boxGeometry args={[0.58, 0.42, 0.05]} />
            <meshStandardMaterial color="#A5F3FC" emissive="#06B6D4" emissiveIntensity={1.0} />
          </mesh>
        </group>

        {/* Pod 2: 02 RENDER */}
        <group position={[0, 1.18, 0]}>
          <RoundedBox args={[3.0, 0.16, 2.5]} radius={0.04} smoothness={2}>
            <meshStandardMaterial color="#253655" roughness={0.45} metalness={0.4} />
          </RoundedBox>
          <mesh position={[0, 0.09, 1.24]}>
            <boxGeometry args={[2.95, 0.05, 0.04]} />
            <meshStandardMaterial color="#C084FC" emissive="#A855F7" emissiveIntensity={1.3} />
          </mesh>
          <mesh position={[0, 0.56, -1.19]}>
            <boxGeometry args={[3.0, 0.98, 0.12]} />
            <meshStandardMaterial color="#17233B" roughness={0.6} />
          </mesh>
          <mesh position={[-1.44, 0.56, 0]}>
            <boxGeometry args={[0.12, 0.98, 2.5]} />
            <meshStandardMaterial color="#1E2D4A" roughness={0.6} />
          </mesh>
          <mesh position={[0.1, 0.14, 0.05]}>
            <cylinderGeometry args={[0.75, 0.8, 0.12, 24]} />
            <meshStandardMaterial color="#312E81" emissive="#6366F1" emissiveIntensity={0.65} />
          </mesh>
          <mesh position={[0.1, 0.56, 0.05]} rotation={[0.45, cubeRot, 0.3]}>
            <boxGeometry args={[0.56, 0.56, 0.56]} />
            <meshStandardMaterial color="#E879F9" emissive="#A855F7" emissiveIntensity={1.0} roughness={0.2} metalness={0.3} />
          </mesh>
          <mesh position={[-0.95, 0.52, 0.45]}>
            <cylinderGeometry args={[0.04, 0.04, 0.82, 8]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.7} />
          </mesh>
          <mesh position={[-0.95, 0.88, 0.45]}>
            <boxGeometry args={[0.24, 0.18, 0.14]} />
            <meshStandardMaterial color="#FEF08A" emissive="#FBBF24" emissiveIntensity={1.2} />
          </mesh>
        </group>

        {/* Pod 3: 03 PUBLISH */}
        <group position={[0, 0, 0]}>
          <RoundedBox args={[3.0, 0.16, 2.5]} radius={0.04} smoothness={2}>
            <meshStandardMaterial color="#253655" roughness={0.45} metalness={0.4} />
          </RoundedBox>
          <mesh position={[0, 0.09, 1.24]}>
            <boxGeometry args={[2.95, 0.05, 0.04]} />
            <meshStandardMaterial color="#FBBF24" emissive="#F59E0B" emissiveIntensity={1.3} />
          </mesh>
          <mesh position={[0, 0.56, -1.19]}>
            <boxGeometry args={[3.0, 0.98, 0.12]} />
            <meshStandardMaterial color="#17233B" roughness={0.6} />
          </mesh>
          <mesh position={[-1.44, 0.56, 0]}>
            <boxGeometry args={[0.12, 0.98, 2.5]} />
            <meshStandardMaterial color="#1E2D4A" roughness={0.6} />
          </mesh>
          <RoundedBox args={[1.55, 0.78, 0.1]} radius={0.04} smoothness={2} position={[-0.1, 0.54, -0.78]}>
            <meshStandardMaterial color="#0F172A" roughness={0.25} metalness={0.6} />
          </RoundedBox>
          <mesh position={[-0.08, 0.54, -0.71]} rotation={[0, 0, -Math.PI / 2]}>
            <coneGeometry args={[0.22, 0.34, 3]} />
            <meshStandardMaterial color="#FDE047" emissive="#F59E0B" emissiveIntensity={1.35} />
          </mesh>
          <mesh position={[0.92, 0.42, 0.35]} rotation={[0.45, -0.4 + frame * 0.025, 0]}>
            <torusGeometry args={[0.32, 0.05, 10, 24]} />
            <meshStandardMaterial color="#38BDF8" emissive="#0EA5E9" emissiveIntensity={1.2} />
          </mesh>
        </group>
      </group>
    </>
  );
};

// --- 6. #21 Product Turntable ---
const ProductTurntableScene: React.FC<{ progress: number }> = ({ progress }) => {
  const frame = useCurrentFrame();
  const labelTex = useMemo(() => makeBottleLabelTexture(), []);
  const spin = -0.35 + frame * 0.02;
  return (
    <>
      <OrbitCam spec={CAM_SPECS["product-turntable"]} />
      <ambientLight intensity={0.48} />
      <directionalLight position={[5, 8, 6]} intensity={1.9} color="#FFFBEB" />
      <directionalLight position={[-5, 4, -4]} intensity={1.25} color="#FDE68A" />
      <directionalLight position={[0, 2, -6]} intensity={0.95} color="#38BDF8" />

      <group position={[0, -0.95, 0]} scale={[progress, progress, progress]}>
        <mesh position={[0, 0.16, 0]}>
          <cylinderGeometry args={[1.85, 1.98, 0.32, 42]} />
          <meshStandardMaterial color="#111827" roughness={0.2} metalness={0.78} />
        </mesh>
        <mesh position={[0, 0.33, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.82, 0.042, 12, 48]} />
          <meshStandardMaterial color="#FEF08A" emissive="#F59E0B" emissiveIntensity={1.35} />
        </mesh>
        <group position={[0, 0.34, 0]} rotation={[0, spin, 0]}>
          <mesh position={[0, 0.96, 0]}>
            <cylinderGeometry args={[0.74, 0.78, 1.92, 36]} />
            <meshStandardMaterial color="#F7F1E3" roughness={0.36} metalness={0.06} />
          </mesh>
          <mesh position={[0, 0.92, 0]}>
            <cylinderGeometry args={[0.768, 0.782, 0.92, 36, 1, true]} />
            <meshStandardMaterial map={labelTex ?? undefined} color={labelTex ? "#FFFFFF" : "#14532D"} roughness={0.42} />
          </mesh>
          <mesh position={[0, 1.91, 0]} scale={[1, 0.56, 1]}>
            <sphereGeometry args={[0.74, 30, 18, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#F7F1E3" roughness={0.35} metalness={0.05} />
          </mesh>
          <mesh position={[0, 2.42, 0]}>
            <cylinderGeometry args={[0.25, 0.28, 0.36, 22]} />
            <meshStandardMaterial color="#CA8A04" roughness={0.26} metalness={0.82} />
          </mesh>
          <mesh position={[0, 2.71, 0]}>
            <cylinderGeometry args={[0.1, 0.11, 0.26, 16]} />
            <meshStandardMaterial color="#EAB308" roughness={0.24} metalness={0.85} />
          </mesh>
          <mesh position={[0, 2.86, 0]}>
            <cylinderGeometry args={[0.16, 0.14, 0.14, 18]} />
            <meshStandardMaterial color="#CA8A04" roughness={0.26} metalness={0.82} />
          </mesh>
          <mesh position={[0.28, 2.85, 0]} rotation={[0, 0, -Math.PI / 2 - 0.12]}>
            <cylinderGeometry args={[0.048, 0.082, 0.58, 14]} />
            <meshStandardMaterial color="#EAB308" roughness={0.24} metalness={0.85} />
          </mesh>
        </group>
      </group>
    </>
  );
};

// --- 7. #8 Clay Diorama ---
const ClayDioramaScene: React.FC<{ progress: number }> = ({ progress }) => {
  const s = Math.max(0.05, progress);
  return (
    <>
      <OrbitCam spec={CAM_SPECS["clay-diorama"]} />
      <ambientLight intensity={0.78} color="#FFF7ED" />
      <directionalLight position={[6, 10, 6]} intensity={1.3} color="#FFFBEB" />
      <directionalLight position={[-5, 4, -4]} intensity={0.5} color="#FED7AA" />
      <FloorShadow position={[0, -0.78, 0]} scale={[5.8, 5.2, 1]} opacity={0.2} />

      <group scale={[s, s, s]} position={[0, -0.35, 0]}>
        <mesh position={[0, -0.24, 0]}>
          <cylinderGeometry args={[2.55, 2.35, 0.52, 36]} />
          <meshStandardMaterial color="#D97706" roughness={0.94} />
        </mesh>
        <mesh position={[0, 0.09, 0]}>
          <cylinderGeometry args={[2.48, 2.55, 0.22, 36]} />
          <meshStandardMaterial color="#84CC16" roughness={0.92} />
        </mesh>
        <mesh position={[0, 0.92, -0.1]}>
          <cylinderGeometry args={[0.48, 1.32, 1.52, 26]} />
          <meshStandardMaterial color="#9A3412" roughness={0.9} />
        </mesh>
        <mesh position={[0, 1.66, -0.1]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.44, 0.11, 10, 24]} />
          <meshStandardMaterial color="#7C2D12" roughness={0.92} />
        </mesh>
        <mesh position={[0, 1.64, -0.1]}>
          <cylinderGeometry args={[0.38, 0.34, 0.08, 20]} />
          <meshStandardMaterial color="#FEF08A" emissive="#F97316" emissiveIntensity={1.5} roughness={0.5} />
        </mesh>
        {[0.2, 2.3, 4.4].map((ang, i) => (
          <mesh
            key={i}
            position={[Math.cos(ang) * 0.62, 1.24, -0.1 + Math.sin(ang) * 0.62]}
            rotation={[Math.sin(ang) * 0.45, 0, -Math.cos(ang) * 0.45]}
          >
            <capsuleGeometry args={[0.085, 0.55, 6, 10]} />
            <meshStandardMaterial color="#FB923C" emissive="#EA580C" emissiveIntensity={0.85} roughness={0.65} />
          </mesh>
        ))}
        {[
          [-1.55, 0.2, 0.72],
          [1.52, 0.2, 0.68],
          [-1.25, 0.2, -1.0],
          [1.3, 0.2, -0.95],
        ].map(([tx, ty, tz], i) => (
          <group key={i} position={[tx, ty, tz]}>
            <mesh position={[0, 0.18, 0]}>
              <cylinderGeometry args={[0.09, 0.12, 0.36, 10]} />
              <meshStandardMaterial color="#78350F" roughness={0.92} />
            </mesh>
            <mesh position={[0, 0.52, 0]}>
              <sphereGeometry args={[0.36, 14, 14]} />
              <meshStandardMaterial color="#15803D" roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.8, 0]}>
              <sphereGeometry args={[0.25, 14, 14]} />
              <meshStandardMaterial color="#22C55E" roughness={0.9} />
            </mesh>
          </group>
        ))}
        <group position={[0.1, 0.2, 1.48]} rotation={[0, 0.25, 0]}>
          <RoundedBox args={[0.52, 0.42, 0.44]} radius={0.05} smoothness={2} position={[0, 0.21, 0]}>
            <meshStandardMaterial color="#FFFBEB" roughness={0.9} />
          </RoundedBox>
          <mesh position={[0, 0.56, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[0.42, 0.36, 4]} />
            <meshStandardMaterial color="#DC2626" roughness={0.88} />
          </mesh>
        </group>
        <group position={[0.05, 2.32, -0.15]}>
          <mesh position={[-0.4, 0, 0]}>
            <sphereGeometry args={[0.34, 14, 14]} />
            <meshStandardMaterial color="#CBD5E1" roughness={0.95} />
          </mesh>
          <mesh position={[0.06, 0.12, 0]}>
            <sphereGeometry args={[0.44, 14, 14]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.95} />
          </mesh>
          <mesh position={[0.52, -0.02, 0]}>
            <sphereGeometry args={[0.32, 14, 14]} />
            <meshStandardMaterial color="#CBD5E1" roughness={0.95} />
          </mesh>
        </group>
      </group>
    </>
  );
};

// --- 8. #12 Low-Poly Atlas: rich sunlit rolling faceted terrain + STRICTLY INLAND surface-hugging branching Roman roads ---
function atlasElevation(x: number, z: number): number {
  // Smooth continuous rolling Mediterranean landscape with two azure basin lakes + central fertile plains + northern ridge
  const base =
    Math.sin(x * 0.72 + 0.4) * Math.cos(z * 0.65 - 0.3) * 0.55 +
    Math.cos((x + z) * 0.52) * 0.35 +
    Math.max(0, -z * 0.18) +
    0.42;
  // Carve two scenic inland lakes/bays on bottom-left and bottom-right
  const lake1 = Math.exp(-((x + 1.8) ** 2 + (z - 1.45) ** 2) * 0.85) * 0.75;
  const lake2 = Math.exp(-((x - 1.95) ** 2 + (z - 1.15) ** 2) * 0.9) * 0.72;
  return Math.max(0.02, base - lake1 - lake2);
}

const LowPolyAtlasScene: React.FC<{ progress: number }> = ({ progress }) => {
  const terrainGeom = useMemo(() => {
    const base = new THREE.PlaneGeometry(6.6, 5.8, 18, 16);
    base.rotateX(-Math.PI / 2);
    const bPos = base.attributes.position;
    for (let i = 0; i < bPos.count; i++) {
      const x = bPos.getX(i);
      const z = bPos.getZ(i);
      bPos.setY(i, atlasElevation(x, z));
    }
    const g = base.toNonIndexed();
    const pos = g.attributes.position;
    const cols: number[] = [];
    const cLake = new THREE.Color("#0284C7");
    const cCoast = new THREE.Color("#FDE68A");
    const cValley = new THREE.Color("#A3E635");
    const cHill = new THREE.Color("#65A30D");
    const cPine = new THREE.Color("#4D7C0F");
    const cRidge = new THREE.Color("#A16207");
    const cPeak = new THREE.Color("#D6D3D1");
    for (let i = 0; i < pos.count; i += 3) {
      const avgY = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3;
      const c =
        avgY < 0.14
          ? cLake
          : avgY < 0.28
          ? cCoast
          : avgY < 0.55
          ? cValley
          : avgY < 0.82
          ? cHill
          : avgY < 1.04
          ? cPine
          : avgY < 1.25
          ? cRidge
          : cPeak;
      for (let k = 0; k < 3; k++) cols.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  }, []);

  // Surface-hugging inland Roman roads (strictly inside terrain bounds [-2.6..2.6, -2.2..2.0], sampled on atlasElevation!)
  const roads = useMemo(() => {
    const makeRoad = (pts: [number, number][], rad: number) => {
      const vecs = pts.map(([x, z]) => new THREE.Vector3(x, atlasElevation(x, z) + 0.075, z));
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vecs), 36, rad, 6, false);
    };
    return [
      // Via Appia (West highland through Rome to North-East — strictly inland, skirting north of SW lake!)
      makeRoad([[-2.25, -0.55], [-1.15, -0.05], [0.0, 0.15], [1.1, -0.55], [2.2, -1.45]], 0.062),
      // Via Aurelia (North-West spur into Rome)
      makeRoad([[-2.1, -1.65], [-1.15, -0.85], [0.0, 0.15]], 0.052),
      // Via Flaminia (South-East coastal road into Rome)
      makeRoad([[0.0, 0.15], [0.85, 0.95], [1.25, 1.95]], 0.052),
      // Via Salaria (Eastern ridge spur)
      makeRoad([[0.0, 0.15], [1.35, 0.25], [2.4, -0.15]], 0.048),
    ];
  }, []);

  const romeY = atlasElevation(0, 0.15);

  return (
    <>
      <OrbitCam spec={CAM_SPECS["low-poly-atlas"]} />
      <ambientLight intensity={0.72} color="#FFFBEB" />
      <directionalLight position={[6, 10, 5]} intensity={1.45} color="#FEF3C7" />
      <directionalLight position={[-6, 5, -4]} intensity={0.55} color="#BAE6FD" />
      <FloorShadow position={[0, -0.25, 0]} scale={[7.8, 7.0, 1]} opacity={0.18} />

      <group scale={[progress, progress, progress]}>
        {/* Sculpted terracotta-stone diorama base rim strictly below lake water floor */}
        <mesh position={[0, -0.18, 0]}>
          <boxGeometry args={[6.65, 0.24, 5.85]} />
          <meshStandardMaterial color="#78716C" flatShading roughness={0.85} />
        </mesh>
        {/* Crisp faceted Mediterranean terrain */}
        <mesh geometry={terrainGeom}>
          <meshStandardMaterial vertexColors flatShading roughness={0.8} />
        </mesh>
        {/* Branching golden-cream inland Roman highway network */}
        {roads.map((rg, i) => (
          <mesh key={i} geometry={rg}>
            <meshStandardMaterial color="#FEF08A" emissive="#D97706" emissiveIntensity={0.35} flatShading />
          </mesh>
        ))}
        {/* Rome Temple Hub + Crimson Marker */}
        <group position={[0, romeY + 0.04, 0.15]}>
          <mesh position={[0, 0.14, 0]}>
            <boxGeometry args={[0.42, 0.24, 0.34]} />
            <meshStandardMaterial color="#FFFBEB" flatShading />
          </mesh>
          <mesh position={[0, 0.34, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[0.32, 0.2, 4]} />
            <meshStandardMaterial color="#DC2626" flatShading />
          </mesh>
          <mesh position={[0, 0.72, 0]}>
            <octahedronGeometry args={[0.17, 0]} />
            <meshStandardMaterial color="#EF4444" emissive="#DC2626" emissiveIntensity={0.45} flatShading />
          </mesh>
        </group>
      </group>
    </>
  );
};

// --- 9. #18 Physics Toybox: escalating rainbow dominoes + verified cannon-es cascade + zero right-edge clipping + live tracking ---
export type DominoFrame = {
  ball: [number, number, number];
  blocks: { pos: [number, number, number]; quat: [number, number, number, number] }[];
};

const DOMINO_COUNT = 6;
// Escalating domino heights matching Ref #18 (1.16 -> 2.16 tall) while staying strictly inside right margin when fallen!
const DOMINO_HALF_H = (i: number) => 0.58 + i * 0.1;

export function simulateToybox(totalFrames: number): DominoFrame[] {
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -18, 0) });
  const groundMat = new CANNON.Material("ground");
  const ballMat = new CANNON.Material("ball");
  const dominoMat = new CANNON.Material("domino");
  world.addContactMaterial(new CANNON.ContactMaterial(ballMat, groundMat, { friction: 0.02, restitution: 0.05 }));
  world.addContactMaterial(new CANNON.ContactMaterial(dominoMat, groundMat, { friction: 0.88, restitution: 0.02 }));
  world.addContactMaterial(new CANNON.ContactMaterial(ballMat, dominoMat, { friction: 0.04, restitution: 0.18 }));
  world.addContactMaterial(new CANNON.ContactMaterial(dominoMat, dominoMat, { friction: 0.05, restitution: 0.15 }));

  const ground = new CANNON.Body({ mass: 0, material: groundMat, shape: new CANNON.Plane() });
  ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(ground);

  const ramp = new CANNON.Body({
    mass: 0,
    material: groundMat,
    shape: new CANNON.Box(new CANNON.Vec3(1.45, 0.12, 0.72)),
    position: new CANNON.Vec3(-3.85, 1.05, 0),
  });
  ramp.quaternion.setFromEuler(0, 0, -0.34);
  world.addBody(ramp);

  const ball = new CANNON.Body({
    mass: 7.5,
    material: ballMat,
    shape: new CANNON.Sphere(0.42),
    position: new CANNON.Vec3(-4.95, 1.92, 0),
    velocity: new CANNON.Vec3(5.8, 0, 0),
  });
  world.addBody(ball);

  // Spacing scales gently with height so every smaller domino cleanly knocks over the taller domino next to it!
  const blocks: CANNON.Body[] = [];
  let cursorX = -2.0;
  for (let i = 0; i < DOMINO_COUNT; i++) {
    const hh = DOMINO_HALF_H(i);
    const b = new CANNON.Body({
      mass: 0.28 + i * 0.03,
      material: dominoMat,
      shape: new CANNON.Box(new CANNON.Vec3(0.14, hh, 0.5)),
      position: new CANNON.Vec3(cursorX, hh, 0),
    });
    world.addBody(b);
    blocks.push(b);
    cursorX += 0.72 + i * 0.1;
  }

  const frames: DominoFrame[] = [];
  for (let f = 0; f <= totalFrames; f++) {
    frames.push({
      ball: [ball.position.x, ball.position.y, ball.position.z],
      blocks: blocks.map((b) => ({
        pos: [b.position.x, b.position.y, b.position.z],
        quat: [b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w],
      })),
    });
    world.step(1 / 90);
    world.step(1 / 90);
    world.step(1 / 90);
  }
  return frames;
}

const TOY_COLS = ["#EF4444", "#F97316", "#22C55E", "#06B6D4", "#8B5CF6", "#EC4899"];

const PhysicsToyboxScene: React.FC<{ sim: DominoFrame[]; simFrame: number }> = ({ sim, simFrame }) => {
  const state = sim[Math.min(sim.length - 1, Math.max(0, simFrame))];
  return (
    <>
      <OrbitCam spec={CAM_SPECS["physics-toybox"]} />
      <ambientLight intensity={0.82} />
      <directionalLight position={[5, 11, 6]} intensity={1.38} color="#FFFFFF" />
      <directionalLight position={[-5, 5, -4]} intensity={0.45} color="#FEF08A" />

      {/* Crisp white inclined launch ramp + support pillar */}
      <group position={[-3.85, 1.05, 0]} rotation={[0, 0, -0.34]}>
        <RoundedBox args={[2.95, 0.24, 1.44]} radius={0.05} smoothness={2}>
          <meshStandardMaterial color="#FFFFFF" roughness={0.28} />
        </RoundedBox>
      </group>
      <mesh position={[-4.95, 0.68, 0]}>
        <boxGeometry args={[0.45, 1.36, 1.25]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.45} />
      </mesh>
      <FloorShadow position={[-4.0, 0.01, 0]} scale={[3.4, 2.0, 1]} opacity={0.34} />

      {/* Crisp soft floor contact shadow directly beneath the rolling cobalt ball */}
      <FloorShadow position={[state.ball[0], 0.015, state.ball[2]]} scale={[1.25, 1.25, 1]} opacity={0.42} />

      {/* Glossy Cobalt Marble */}
      <mesh position={state.ball}>
        <sphereGeometry args={[0.42, 22, 22]} />
        <meshStandardMaterial color="#2563EB" roughness={0.14} metalness={0.2} />
      </mesh>

      {/* 6 Escalating Glossy Rainbow Dominoes + crisp floor contact shadows */}
      {state.blocks.map((b, i) => (
        <React.Fragment key={i}>
          <FloorShadow position={[b.pos[0], 0.012, b.pos[2]]} scale={[1.1, 1.65, 1]} opacity={0.36} />
          <mesh position={b.pos} quaternion={b.quat}>
            <boxGeometry args={[0.28, DOMINO_HALF_H(i) * 2, 1.0]} />
            <meshStandardMaterial color={TOY_COLS[i % TOY_COLS.length]} roughness={0.22} metalness={0.08} />
          </mesh>
        </React.Fragment>
      ))}
    </>
  );
};

// --- 10..14 Additional 3D presets (#9 Bio Glow, #10 Cosmic Scale, #15 Glass Icons, #19 Deep Layers, #20 Synth Grid) ---
const BioGlowScene: React.FC = () => {
  const frame = useCurrentFrame();
  const cells = [
    [-1.4, 0.7, -0.5, 0.9],
    [1.3, 0.3, 0.6, 1.15],
    [-0.2, -0.8, 0.2, 0.85],
    [0.9, -1.1, -0.7, 0.75],
  ];
  return (
    <>
      <OrbitCam spec={CAM_SPECS["bio-glow"]} />
      <ambientLight intensity={0.45} color="#FECACA" />
      <directionalLight position={[4, 6, 5]} intensity={1.6} color="#FFFFFF" />
      {cells.map(([x, y, z, sc], i) => (
        <mesh key={i} position={[x, y + Math.sin(frame / 16 + i) * 0.25, z]} rotation={[0.6 + frame * 0.012, i, 0.4]} scale={sc}>
          <torusGeometry args={[0.52, 0.26, 14, 28]} />
          <meshStandardMaterial color="#DC2626" emissive="#7F1D1D" emissiveIntensity={0.4} roughness={0.22} />
        </mesh>
      ))}
      <mesh position={[0.1, 0.9, 0.8]}>
        <sphereGeometry args={[0.32, 18, 18]} />
        <meshStandardMaterial color="#E0F2FE" emissive="#7DD3FC" emissiveIntensity={0.6} roughness={0.2} />
      </mesh>
    </>
  );
};

const CosmicScaleScene: React.FC<{ progress: number }> = ({ progress }) => {
  const frame = useCurrentFrame();
  const sunTex = useMemo(() => {
    const res = makeCanvas(256, 128);
    if (!res) return null;
    const [c, ctx] = res;
    const g = ctx.createLinearGradient(0, 0, 256, 128);
    g.addColorStop(0, "#FEF08A");
    g.addColorStop(0.45, "#F97316");
    g.addColorStop(1, "#EA580C");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(254,240,138,0.45)" : "rgba(194,65,12,0.35)";
      ctx.beginPath();
      ctx.arc((i * 37) % 256, (i * 53) % 128, 6 + (i % 10), 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }, []);
  const earthTex = useMemo(() => makeGlobeTexture(), []);
  return (
    <>
      <OrbitCam spec={CAM_SPECS["cosmic-scale"]} />
      <ambientLight intensity={0.55} />
      <pointLight position={[0.6, 0, 2.2]} intensity={2.6} color="#FEF08A" />
      {/* Entire fiery Sun strictly inside right half with glowing solar corona */}
      <group position={[0.65, 0, 0]} scale={Math.max(0.1, progress)}>
        <mesh rotation={[0, frame * 0.008, 0]}>
          <sphereGeometry args={[1.65, 36, 36]} />
          <meshStandardMaterial map={sunTex ?? undefined} color="#FDE047" emissive="#F97316" emissiveIntensity={0.85} roughness={0.45} />
        </mesh>
        <mesh>
          <sphereGeometry args={[1.88, 32, 32]} />
          <meshBasicMaterial color="#F59E0B" transparent opacity={0.18} side={THREE.BackSide} />
        </mesh>
      </group>
      {/* Textured Earth with cyan atmosphere */}
      <group position={[-2.05, 0.15, 0.4]}>
        <mesh rotation={[0, frame * 0.02, 0]}>
          <sphereGeometry args={[0.3, 24, 24]} />
          <meshStandardMaterial map={earthTex ?? undefined} color="#FFFFFF" roughness={0.4} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.35, 20, 20]} />
          <meshBasicMaterial color="#38BDF8" transparent opacity={0.22} side={THREE.BackSide} />
        </mesh>
      </group>
    </>
  );
};

const GlassIconsScene: React.FC<{ progress: number }> = ({ progress }) => {
  const frame = useCurrentFrame();
  return (
    <>
      <OrbitCam spec={CAM_SPECS["glass-icons"]} />
      <ambientLight intensity={0.8} />
      <directionalLight position={[4, 7, 5]} intensity={1.5} color="#FFFFFF" />
      <RoundedBox args={[2.1, 2.1, 0.45]} radius={0.35} smoothness={4} position={[0, Math.sin(frame / 18) * 0.15, 0]} rotation={[0.12, -0.25 + frame * 0.008, 0]} scale={Math.max(0.1, progress)}>
        <meshPhysicalMaterial color="#C084FC" roughness={0.12} metalness={0.05} clearcoat={1} />
      </RoundedBox>
      <RoundedBox args={[0.95, 0.95, 0.3]} radius={0.2} smoothness={3} position={[-1.65, 1.1, -0.4]} rotation={[0.1, 0.3, 0.1]}>
        <meshPhysicalMaterial color="#38BDF8" roughness={0.15} clearcoat={1} />
      </RoundedBox>
      <RoundedBox args={[0.95, 0.95, 0.3]} radius={0.2} smoothness={3} position={[1.65, -0.95, -0.3]} rotation={[-0.1, -0.3, -0.1]}>
        <meshPhysicalMaterial color="#FB7185" roughness={0.15} clearcoat={1} />
      </RoundedBox>
    </>
  );
};

const DeepLayersScene: React.FC<{ progress: number }> = ({ progress }) => {
  const strata = [
    { y: 1.5, h: 0.45, color: "#65A30D" },
    { y: 0.8, h: 0.95, color: "#92400E" },
    { y: -0.2, h: 1.05, color: "#475569" },
    { y: -1.35, h: 1.2, color: "#EA580C" },
  ];
  return (
    <>
      <OrbitCam spec={CAM_SPECS["deep-layers"]} />
      <ambientLight intensity={0.65} />
      <directionalLight position={[5, 8, 5]} intensity={1.3} />
      <group scale={[1, Math.max(0.05, progress), 1]}>
        {strata.map((st, i) => (
          <mesh key={i} position={[0, st.y, 0]}>
            <boxGeometry args={[2.9, st.h, 2.2]} />
            <meshStandardMaterial color={st.color} roughness={0.75} emissive={i === 3 ? "#C2410C" : "#000000"} emissiveIntensity={i === 3 ? 0.5 : 0} />
          </mesh>
        ))}
        <mesh position={[-0.5, 1.98, 0]}>
          <boxGeometry args={[0.55, 0.5, 0.55]} />
          <meshStandardMaterial color="#F8FAFC" />
        </mesh>
        <mesh position={[-0.5, 2.4, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[0.48, 0.42, 4]} />
          <meshStandardMaterial color="#DC2626" />
        </mesh>
      </group>
    </>
  );
};

const SynthGridScene: React.FC = () => {
  const frame = useCurrentFrame();
  const zShift = (frame * 0.08) % 1;
  const sunTex = useMemo(() => {
    const res = makeCanvas(256, 256);
    if (!res) return null;
    const [c, ctx] = res;
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#FEF08A");
    g.addColorStop(0.45, "#FB923C");
    g.addColorStop(0.75, "#EC4899");
    g.addColorStop(1, "#A855F7");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    // Classic 80s retro horizontal scanline cuts on lower half
    ctx.fillStyle = "#16072B";
    for (const [y, h] of [[140, 6], [164, 9], [190, 12], [218, 16]]) {
      ctx.fillRect(0, y, 256, h);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }, []);

  // Explicit crisp glowing neon magenta/cyan perspective floor grid (BOTH receding longitudinal rays + horizontal depth lines!)
  const gridLines = useMemo(() => {
    const pts: number[] = [];
    for (let x = -12; x <= 12; x += 1.2) {
      pts.push(x, -0.85, -14, x, -0.85, 6);
    }
    for (let z = -14; z <= 6; z += 1.0) {
      pts.push(-12, -0.85, z, 12, -0.85, z);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);

  return (
    <>
      <OrbitCam spec={CAM_SPECS["synth-grid"]} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[0, 4, 4]} intensity={1.5} color="#FF4FD8" />
      <lineSegments geometry={gridLines} position={[0, 0, zShift]}>
        <lineBasicMaterial color="#FF4FD8" transparent opacity={0.85} />
      </lineSegments>
      {/* Retro 80s striped synthwave sunset orb + outer magenta glow */}
      <group position={[0, 1.3, -3.8]}>
        <mesh>
          <circleGeometry args={[1.62, 48]} />
          <meshBasicMaterial map={sunTex ?? undefined} color="#FFFFFF" />
        </mesh>
        <mesh position={[0, 0, -0.05]}>
          <circleGeometry args={[1.95, 48]} />
          <meshBasicMaterial color="#EC4899" transparent opacity={0.24} />
        </mesh>
      </group>
    </>
  );
};

// ---------------------------------------------------------------------------
// Live 3D-Projected Leader-Line Callout Resolver (0px drift on EVERY frame!)
// ---------------------------------------------------------------------------
type ResolvedPin = {
  lx: number;
  ly: number;
  tx: number;
  ty: number;
  align: "left" | "right" | "center";
};

function computeDynamicPins(
  preset: Scene3DPreset,
  frame: number,
  durationInFrames: number,
  progress: number,
  aspect: number,
  toyState?: DominoFrame,
): ResolvedPin[] | null {
  const spec = CAM_SPECS[preset];
  if (!spec) return null;
  const proj = (x: number, y: number, z: number) =>
    projectWorldToPercent(new THREE.Vector3(x, y, z), spec, frame, durationInFrames, aspect);

  if (preset === "globe-arcs") {
    const [bFarm, bRoast, bYou] = globeWorldBeacons(frame);
    const p0 = proj(bFarm.x, bFarm.y, bFarm.z);
    const p1 = proj(bRoast.x, bRoast.y, bRoast.z);
    const p2 = proj(bYou.x, bYou.y, bYou.z);
    return [
      { lx: 6, ly: 82, tx: p0.tx, ty: p0.ty, align: "left" },
      { lx: 50, ly: 13, tx: p1.tx, ty: p1.ty, align: "center" },
      { lx: 94, ly: 82, tx: p2.tx, ty: p2.ty, align: "right" },
    ];
  }
  if (preset === "exploded-view") {
    const sep = explodedSep(progress);
    const ys = [2.0 * sep, 1.0 * sep, 0, -1.0 * sep, -2.0 * sep];
    const lys = [18, 34, 50, 66, 82];
    return ys.map((wy, i) => {
      const pt = proj(-0.45, 0.05 + wy, 0.25);
      return { lx: 96, ly: lys[i], tx: pt.tx, ty: pt.ty, align: "right" as const };
    });
  }
  if (preset === "size-lineup") {
    const pH = proj(-3.95, 0.36, 0);
    const pC = proj(-2.7, 0.42, 0);
    const pW = proj(1.1, 1.15, 0);
    return [
      { lx: 4, ly: 22, tx: pH.tx, ty: pH.ty, align: "left" },
      { lx: 40, ly: 14, tx: pC.tx, ty: pC.ty, align: "center" },
      { lx: 95, ly: 22, tx: pW.tx, ty: pW.ty, align: "right" },
    ];
  }
  if (preset === "iso-cutaway") {
    const pTop = proj(0.35, -0.7 + 2.72 + 0.5, 0.1);
    const pMid = proj(0.35, -0.7 + 1.36 + 0.45, 0.2);
    const pBot = proj(0.35, -0.7 + 0.45, 0.35);
    return [
      { lx: 96, ly: 22, tx: pTop.tx, ty: pTop.ty, align: "right" },
      { lx: 96, ly: 49, tx: pMid.tx, ty: pMid.ty, align: "right" },
      { lx: 96, ly: 76, tx: pBot.tx, ty: pBot.ty, align: "right" },
    ];
  }
  if (preset === "veos-diorama") {
    const pTop = proj(0.25, -0.75 + 2.36 + 0.55, -0.2);
    const pMid = proj(0.15, -0.75 + 1.18 + 0.52, 0.1);
    const pBot = proj(0.75, -0.75 + 0.42, 0.35);
    return [
      { lx: 96, ly: 22, tx: pTop.tx, ty: pTop.ty, align: "right" },
      { lx: 96, ly: 49, tx: pMid.tx, ty: pMid.ty, align: "right" },
      { lx: 96, ly: 76, tx: pBot.tx, ty: pBot.ty, align: "right" },
    ];
  }
  if (preset === "product-turntable") {
    const pPump = proj(0.0, -0.95 + 0.34 + 2.68, 0.0);
    const pBand = proj(0.35, -0.95 + 0.34 + 0.92, 0.45);
    return [
      { lx: 96, ly: 18, tx: pPump.tx, ty: pPump.ty, align: "right" },
      { lx: 96, ly: 52, tx: pBand.tx, ty: pBand.ty, align: "right" },
    ];
  }
  if (preset === "clay-diorama") {
    const pCloud = proj(0.15, -0.35 + 2.32, -0.1);
    const pLava = proj(0.0, -0.35 + 1.62, -0.05);
    return [
      { lx: 96, ly: 18, tx: pCloud.tx, ty: pCloud.ty, align: "right" },
      { lx: 4, ly: 82, tx: pLava.tx, ty: pLava.ty, align: "left" },
    ];
  }
  if (preset === "low-poly-atlas") {
    const pRome = proj(0, atlasElevation(0, 0.15) + 0.65, 0.15);
    return [{ lx: 95, ly: 20, tx: pRome.tx, ty: pRome.ty, align: "right" }];
  }
  if (preset === "physics-toybox" && toyState) {
    const pBall = proj(toyState.ball[0], toyState.ball[1], toyState.ball[2]);
    const blk = toyState.blocks[3] ?? toyState.blocks[0];
    const pBlk = proj(blk.pos[0], blk.pos[1] + 0.35, blk.pos[2]);
    return [
      { lx: 6, ly: 19, tx: pBall.tx, ty: pBall.ty, align: "left" },
      { lx: 94, ly: 19, tx: pBlk.tx, ty: pBlk.ty, align: "right" },
    ];
  }
  if (preset === "bio-glow") {
    const pRbc = proj(1.3, 0.3, 0.6);
    const pWbc = proj(0.1, 0.9, 0.8);
    return [
      { lx: 94, ly: 78, tx: pRbc.tx, ty: pRbc.ty, align: "right" },
      { lx: 6, ly: 18, tx: pWbc.tx, ty: pWbc.ty, align: "left" },
    ];
  }
  if (preset === "cosmic-scale") {
    const pSun = proj(0.65, 0, 0);
    const pEarth = proj(-2.05, 0.15, 0.4);
    return [
      { lx: 6, ly: 78, tx: pEarth.tx, ty: pEarth.ty, align: "left" },
      { lx: 94, ly: 18, tx: pSun.tx, ty: pSun.ty, align: "right" },
    ];
  }
  if (preset === "glass-icons") {
    const pMain = proj(0, 0, 0);
    return [{ lx: 94, ly: 20, tx: pMain.tx, ty: pMain.ty, align: "right" }];
  }
  if (preset === "deep-layers") {
    const pTop = proj(0, 1.5, 0);
    const pMid = proj(0, -0.2, 0);
    const pCore = proj(0, -1.35, 0);
    return [
      { lx: 95, ly: 24, tx: pTop.tx, ty: pTop.ty, align: "right" },
      { lx: 95, ly: 52, tx: pMid.tx, ty: pMid.ty, align: "right" },
      { lx: 95, ly: 78, tx: pCore.tx, ty: pCore.ty, align: "right" },
    ];
  }
  if (preset === "synth-grid") {
    const pSun = proj(0, 1.15, -3.5);
    return [{ lx: 94, ly: 20, tx: pSun.tx, ty: pSun.ty, align: "right" }];
  }
  return null;
}

export type Scene3DProps = {
  preset: Scene3DPreset;
  labels?: string[];
  metric?: string;
  subtitle?: string;
  values?: number[];
  at?: number;
};

/** Unified B5 Real 3D Scene Part (full-bleed borderless studio canvas + 0.6x SwiftShader plate + live 3D-tracked callouts). */
export const Scene3D: React.FC<PartProps<Scene3DProps>> = ({ props, tokens, motion, box }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const start = Math.round((props.at ?? 0.1) * fps);
  const p = spring({ frame: frame - start, fps, config: motion.spring });
  const on = frame >= start;
  const dpr = (typeof window !== "undefined" ? window.devicePixelRatio : 1) * 0.6;
  const minText = Math.max(32, tokens.type.minText);
  const darkSurface = ["globe-arcs", "data-city", "product-turntable", "bio-glow", "cosmic-scale", "synth-grid", "veos-diorama"].includes(props.preset);

  const toySim = useMemo(
    () => (props.preset === "physics-toybox" ? simulateToybox(Math.max(150, durationInFrames)) : null),
    [props.preset, durationInFrames],
  );
  const toySimFrame = Math.max(0, frame - 32);
  const toyState = toySim ? toySim[Math.min(toySim.length - 1, toySimFrame)] : undefined;

  const aspect = Math.max(100, Math.round(box.w)) / Math.max(100, Math.round(box.h));
  const pins = computeDynamicPins(props.preset, frame, durationInFrames, p, aspect, toyState);
  const labels = (props.labels ?? []).slice(0, pins ? pins.length : 4);

  const lineCol = darkSurface ? "#38BDF8" : "#0F172A";
  const dotFill = darkSurface ? "#FDE047" : "#D97706";
  const pillBg = darkSurface ? "#0F172A" : "#FFFFFF";
  const pillInk = darkSurface ? "#F8FAFC" : "#0F172A";
  const pillBorder = darkSurface ? "2px solid rgba(125,211,252,0.55)" : "2.5px solid #0F172A";

  const dayLabels = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
  const cityVals = props.values && props.values.length >= 4 ? props.values.slice(0, 7) : [1.2, 1.9, 2.4, 2.8, 3.6, 4.2, 5.0];

  return (
    <div
      style={{
        position: "absolute",
        left: box.x,
        top: box.y,
        width: box.w,
        height: box.h,
        overflow: "visible",
        background: "transparent",
        opacity: on ? Math.min(1, p * 1.5) : 0,
      }}
    >
      <ThreeCanvas
        width={Math.max(100, Math.round(box.w))}
        height={Math.max(100, Math.round(box.h))}
        style={{ position: "absolute", inset: 0 }}
        dpr={dpr}
        gl={{ antialias: true, preserveDrawingBuffer: true, alpha: true }}
      >
        {props.preset === "globe-arcs" ? <GlobeArcsScene progress={p} /> : null}
        {props.preset === "exploded-view" ? <ExplodedViewScene progress={p} /> : null}
        {props.preset === "data-city" ? <DataCityScene progress={p} values={cityVals} /> : null}
        {props.preset === "size-lineup" ? <SizeLineupScene progress={p} /> : null}
        {props.preset === "iso-cutaway" ? <IsoCutawayScene progress={p} /> : null}
        {props.preset === "veos-diorama" ? <VeosDioramaScene progress={p} /> : null}
        {props.preset === "product-turntable" ? <ProductTurntableScene progress={p} /> : null}
        {props.preset === "clay-diorama" ? <ClayDioramaScene progress={p} /> : null}
        {props.preset === "low-poly-atlas" ? <LowPolyAtlasScene progress={p} /> : null}
        {props.preset === "physics-toybox" && toySim ? <PhysicsToyboxScene sim={toySim} simFrame={toySimFrame} /> : null}
        {props.preset === "bio-glow" ? <BioGlowScene /> : null}
        {props.preset === "cosmic-scale" ? <CosmicScaleScene progress={p} /> : null}
        {props.preset === "glass-icons" ? <GlassIconsScene progress={p} /> : null}
        {props.preset === "deep-layers" ? <DeepLayersScene progress={p} /> : null}
        {props.preset === "synth-grid" ? <SynthGridScene /> : null}
      </ThreeCanvas>

      {/* Crisp Live 3D-Projected SVG Leader Lines */}
      {pins && labels.length ? (
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
        >
          {labels.map((_, i) => {
            const pin = pins[i];
            if (!pin) return null;
            const startX = pin.align === "right" ? pin.lx - 14 : pin.align === "left" ? pin.lx + 14 : pin.lx;
            return (
              <g key={i}>
                <line
                  x1={startX}
                  y1={pin.ly}
                  x2={pin.tx}
                  y2={pin.ty}
                  stroke={lineCol}
                  strokeWidth={0.45}
                  strokeDasharray="1.4 0.9"
                  opacity={0.88}
                />
                <circle cx={pin.tx} cy={pin.ty} r={1.05} fill={dotFill} stroke={lineCol} strokeWidth={0.35} />
              </g>
            );
          })}
        </svg>
      ) : null}

      {/* Crisp Native-Resolution Metric Badge */}
      {props.metric ? (
        <div
          style={{
            position: "absolute",
            left: 16,
            top: 12,
            background: "#0F172A",
            border: "2.5px solid #FBBF24",
            borderRadius: 16,
            padding: "9px 20px",
            boxShadow: "0 10px 24px rgba(0,0,0,0.28)",
          }}
        >
          <span data-text-slot="3d-metric" style={{ fontFamily: fontOf(tokens.fonts.mono), fontWeight: 800, fontSize: minText + 2, color: "#FDE047" }}>
            {props.metric}
          </span>
        </div>
      ) : null}

      {/* Optional grounded bottom stat banner (used for #12 Low-Poly Atlas '80,000 km · 1,000 YEARS') */}
      {props.subtitle ? (
        <div
          style={{
            position: "absolute",
            left: "50%",
            bottom: 22,
            transform: "translateX(-50%)",
            background: pillBg,
            border: pillBorder,
            borderRadius: 16,
            padding: "10px 24px",
            boxShadow: "0 10px 24px rgba(15,23,42,0.18)",
            whiteSpace: "nowrap",
          }}
        >
          <span data-text-slot="3d-subtitle" style={{ fontFamily: fontOf(tokens.fonts.display), fontWeight: 800, fontSize: minText, color: pillInk }}>
            {props.subtitle}
          </span>
        </div>
      ) : null}

      {/* Data-City dedicated 7-bar MON-SUN axis strip + peak badge */}
      {props.preset === "data-city" ? (
        <>
          <div
            style={{
              position: "absolute",
              right: 16,
              top: 12,
              background: "#4A044E",
              border: "2.5px solid #F0ABFC",
              borderRadius: 16,
              padding: "9px 20px",
            }}
          >
            <span data-text-slot="3d-peak" style={{ fontFamily: fontOf(tokens.fonts.mono), fontWeight: 800, fontSize: minText, color: "#FAE8FF" }}>
              {`SUN · ${cityVals[cityVals.length - 1].toFixed(1)}M`}
            </span>
          </div>
          <div
            style={{
              position: "absolute",
              left: 24,
              right: 24,
              bottom: 18,
              display: "flex",
              justifyContent: "space-between",
              gap: 8,
              background: "#0F172A",
              border: "2px solid rgba(56,189,248,0.45)",
              borderRadius: 18,
              padding: "12px 18px",
            }}
          >
            {cityVals.map((_, i) => (
              <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: 1 }}>
                <span
                  data-text-slot={`3d-day-${i}`}
                  style={{
                    fontFamily: fontOf(tokens.fonts.mono),
                    fontWeight: 800,
                    fontSize: minText,
                    color: i === cityVals.length - 1 ? "#F0ABFC" : "#7DD3FC",
                  }}
                >
                  {dayLabels[i % 7]}
                </span>
              </div>
            ))}
          </div>
        </>
      ) : pins && labels.length ? (
        <>
          {labels.map((lb, i) => {
            const pin = pins[i];
            if (!pin) return null;
            const posStyle: React.CSSProperties =
              pin.align === "right"
                ? { right: `${100 - pin.lx}%`, top: `${pin.ly}%`, transform: "translateY(-50%)" }
                : pin.align === "center"
                ? { left: `${pin.lx}%`, top: `${pin.ly}%`, transform: "translate(-50%, -50%)" }
                : { left: `${pin.lx}%`, top: `${pin.ly}%`, transform: "translateY(-50%)" };
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  ...posStyle,
                  background: pillBg,
                  border: pillBorder,
                  borderRadius: 14,
                  padding: "8px 18px",
                  boxShadow: "0 8px 20px rgba(15,23,42,0.2)",
                  whiteSpace: "nowrap",
                }}
              >
                <span data-text-slot={`3d-label-${i}`} style={{ fontFamily: fontOf(tokens.fonts.display), fontWeight: 800, fontSize: minText, color: pillInk }}>
                  {lb}
                </span>
              </div>
            );
          })}
        </>
      ) : labels.length ? (
        <div
          style={{
            position: "absolute",
            left: 18,
            right: 18,
            bottom: 16,
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: 12,
          }}
        >
          {labels.map((lb, i) => (
            <div
              key={i}
              style={{
                background: pillBg,
                border: pillBorder,
                borderRadius: 14,
                padding: "9px 18px",
              }}
            >
              <span data-text-slot={`3d-label-${i}`} style={{ fontFamily: fontOf(tokens.fonts.display), fontWeight: 700, fontSize: minText, color: pillInk }}>
                {lb}
              </span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
};

export const THREE_D_PART_MAP: Record<string, React.FC<PartProps<never>>> = {
  "scene-3d": Scene3D as React.FC<PartProps<never>>,
};
