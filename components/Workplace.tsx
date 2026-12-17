"use client";

import { useEffect, useMemo, useReducer, useRef, type ReactNode } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import * as THREE from "three";
import "./ui.css";

export type V3 = [number, number, number];
export const rnd = (a: number, b: number) => Math.floor(Math.random() * (b - a + 1)) + a;
export const pick = <T,>(list: T[]) => list[rnd(0, list.length - 1)];
export const pill = "u-pill";
export const gold = "u-main";
export const chip = "u-chip";

// All the changing data of a workplace lives in one object that handlers and timers edit directly
export function useSim<T>(init: () => T) {
  const ref = useRef<T | null>(null);
  if (ref.current === null) ref.current = init();
  const [, bump] = useReducer((x: number) => x + 1, 0);
  return [ref.current as T, bump as () => void] as const;
}

/* ---------- textures drawn in code (no image files needed) ---------- */
const cache = new Map<string, THREE.CanvasTexture>();
type Draw = (g: CanvasRenderingContext2D, s: number) => void;
export function tex(key: string, draw: Draw, rx = 1, ry = 1, size = 128) {
  const k = `${key}|${rx}|${ry}`;
  let t = cache.get(k);
  if (!t) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    draw(c.getContext("2d")!, size);
    t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    cache.set(k, t);
  }
  return t;
}
const poly = (g: CanvasRenderingContext2D, pts: number[][], fill: string) => {
  g.fillStyle = fill;
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
};
// classic Malaysian patterned floor tile
export const kopiTile: Draw = (g, s) => {
  g.fillStyle = "#d9c9a3"; g.fillRect(0, 0, s, s);
  const h = s / 2;
  for (const [ox, oy] of [[0, 0], [h, 0], [0, h], [h, h]]) {
    g.fillStyle = "#b9a77f"; g.fillRect(ox, oy, h, 2); g.fillRect(ox, oy, 2, h);
    poly(g, [[ox + h / 2, oy + 6], [ox + h - 6, oy + h / 2], [ox + h / 2, oy + h - 6], [ox + 6, oy + h / 2]], (ox + oy) % s === 0 ? "#8f1d2c" : "#2f6f5e");
    poly(g, [[ox + h / 2, oy + 16], [ox + h - 16, oy + h / 2], [ox + h / 2, oy + h - 16], [ox + 16, oy + h / 2]], "#e8dcc2");
  }
};
export const tiles = (a: string, b: string, grout = "#bfc4c8"): Draw => (g, s) => {
  g.fillStyle = grout; g.fillRect(0, 0, s, s);
  const h = s / 2;
  [[0, 0, a], [h, 0, b], [0, h, b], [h, h, a]].forEach(([x, y, c]) => { g.fillStyle = c as string; g.fillRect(x as number + 2, y as number + 2, h - 4, h - 4); });
};
export const subway = (a: string, grout = "#e9efe9"): Draw => (g, s) => {
  g.fillStyle = grout; g.fillRect(0, 0, s, s);
  const rh = s / 4;
  for (let r = 0; r < 4; r++) for (let c = -1; c < 2; c++) { g.fillStyle = a; g.fillRect(c * (s / 2) + (r % 2 ? s / 4 : 0) + 2, r * rh + 2, s / 2 - 4, rh - 4); }
};
export const carpet = (a: string, b: string): Draw => (g, s) => {
  g.fillStyle = a; g.fillRect(0, 0, s, s);
  g.fillStyle = b;
  for (let i = 0; i < 400; i++) g.fillRect(Math.abs(Math.sin(i * 12.9898) * 43758) % s, Math.abs(Math.sin(i * 78.233) * 24634) % s, 3, 3);
};
export const planks = (a: string, b: string): Draw => (g, s) => {
  for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(0, (i * s) / 4, s, s / 4 - 2); }
  g.fillStyle = "#00000022"; for (let i = 0; i < 4; i++) g.fillRect(0, (i * s) / 4 + s / 4 - 2, s, 2);
};

/* ---------- basic building blocks ---------- */
export function Box({ at, size, color, onClick, name, opacity, map, rot, rough = 0.85, metal = 0, glow }: { at: V3; size: V3; color: string; onClick?: () => void; name?: string; opacity?: number; map?: THREE.Texture; rot?: V3; rough?: number; metal?: number; glow?: string }) {
  return (
    <mesh position={at} rotation={rot} name={name} castShadow={opacity === undefined} receiveShadow onClick={onClick ? (e) => { e.stopPropagation(); onClick(); } : undefined}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} map={map} roughness={rough} metalness={metal} transparent={opacity !== undefined} opacity={opacity ?? 1} emissive={glow ?? "#000000"} emissiveIntensity={glow ? 0.9 : 0} />
    </mesh>
  );
}
export function Cyl({ at, r, r2, h, color, seg = 20, onClick, name, opacity, rot, rough = 0.7, metal = 0, glow }: { at: V3; r: number; r2?: number; h: number; color: string; seg?: number; onClick?: () => void; name?: string; opacity?: number; rot?: V3; rough?: number; metal?: number; glow?: string }) {
  return (
    <mesh position={at} rotation={rot} name={name} castShadow receiveShadow onClick={onClick ? (e) => { e.stopPropagation(); onClick(); } : undefined}>
      <cylinderGeometry args={[r2 ?? r, r, h, seg]} />
      <meshStandardMaterial color={color} roughness={rough} metalness={metal} transparent={opacity !== undefined} opacity={opacity ?? 1} emissive={glow ?? "#000000"} emissiveIntensity={glow ? 0.9 : 0} />
    </mesh>
  );
}

export function Label({ text, at, scale = 1, color = "#14455c", ink = "#ffffff" }: { text: string; at: V3; scale?: number; color?: string; ink?: string }) {
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 384;
    c.height = 96;
    const g = c.getContext("2d")!;
    g.fillStyle = color;
    g.beginPath();
    g.roundRect(4, 4, 376, 88, 44);
    g.fill();
    g.fillStyle = ink;
    g.font = "bold 44px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, 192, 50, 350);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [text, color, ink]);
  return (
    <sprite position={at} scale={[2 * scale, 0.5 * scale, 1]} renderOrder={10}>
      <spriteMaterial map={map} depthTest={false} transparent />
    </sprite>
  );
}

// A more detailed person: head, hair or hijab, eyes, arms, legs, shoes, optional apron or tie
export function Figure({ at, shirt = "#1f7f72", skin = "#b97f59", pants = "#2d3a52", hair = "#17110e", hijab, apron, tie, cap, sit, onClick, name, rot = 0 }: { at: V3; shirt?: string; skin?: string; pants?: string; hair?: string; hijab?: string; apron?: string; tie?: string; cap?: string; sit?: boolean; onClick?: () => void; name?: string; rot?: number }) {
  const up = sit ? 0.58 : 1.05; // hip height
  const m = (c: string, r = 0.8) => <meshStandardMaterial color={c} roughness={r} />;
  return (
    <group position={at} rotation={[0, rot, 0]} name={name} onClick={onClick ? (e) => { e.stopPropagation(); onClick(); } : undefined}>
      {sit ? (
        <>
          {[-0.13, 0.13].map((x) => (
            <group key={x}>
              <mesh position={[x, up, 0.28]} castShadow><boxGeometry args={[0.22, 0.2, 0.6]} />{m(pants)}</mesh>
              <mesh position={[x, 0.3, 0.55]} castShadow><boxGeometry args={[0.18, 0.6, 0.2]} />{m(pants)}</mesh>
              <mesh position={[x, 0.04, 0.62]} castShadow><boxGeometry args={[0.2, 0.1, 0.34]} />{m("#1d1d1d")}</mesh>
            </group>
          ))}
        </>
      ) : (
        [-0.14, 0.14].map((x) => (
          <group key={x}>
            <mesh position={[x, 0.55, 0]} castShadow><boxGeometry args={[0.22, 1.0, 0.24]} />{m(pants)}</mesh>
            <mesh position={[x, 0.05, 0.05]} castShadow><boxGeometry args={[0.22, 0.1, 0.36]} />{m("#1d1d1d")}</mesh>
          </group>
        ))
      )}
      <mesh position={[0, up + 0.35, 0]} scale={[1, 1, 0.72]} castShadow><capsuleGeometry args={[0.28, 0.42, 4, 12]} />{m(shirt)}</mesh>
      {apron && <mesh position={[0, up + 0.22, 0.2]} castShadow><boxGeometry args={[0.46, 0.62, 0.05]} />{m(apron)}</mesh>}
      {tie && <mesh position={[0, up + 0.4, 0.2]}><boxGeometry args={[0.08, 0.4, 0.03]} />{m(tie)}</mesh>}
      {[-1, 1].map((d) => (
        <group key={d}>
          <mesh position={[d * 0.37, up + 0.32, sit ? 0.12 : 0]} rotation={[sit ? -0.5 : 0, 0, d * 0.08]} castShadow><capsuleGeometry args={[0.085, 0.5, 4, 8]} />{m(shirt)}</mesh>
          <mesh position={[d * 0.4, up - 0.02, sit ? 0.3 : 0]}><sphereGeometry args={[0.085, 10, 8]} />{m(skin)}</mesh>
        </group>
      ))}
      <mesh position={[0, up + 0.78, 0]}><cylinderGeometry args={[0.09, 0.1, 0.12, 10]} />{m(skin)}</mesh>
      <mesh position={[0, up + 0.98, 0]} scale={[0.92, 1.08, 1]} castShadow><sphereGeometry args={[0.23, 18, 14]} />{m(skin, 0.6)}</mesh>
      {[-0.08, 0.08].map((x) => <mesh key={x} position={[x, up + 1.0, 0.2]}><sphereGeometry args={[0.028, 8, 6]} />{m("#14100d", 0.3)}</mesh>)}
      <mesh position={[0, up + 0.92, 0.21]} scale={[1.6, 0.5, 0.5]}><sphereGeometry args={[0.03, 8, 6]} />{m("#8a4b3b", 0.5)}</mesh>
      {hijab ? (
        <>
          <mesh position={[0, up + 1.02, -0.04]} scale={[1.04, 1.1, 1.0]} castShadow><sphereGeometry args={[0.26, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.78]} />{m(hijab, 0.9)}</mesh>
          <mesh position={[0, up + 0.7, -0.02]} castShadow><cylinderGeometry args={[0.2, 0.36, 0.38, 14]} />{m(hijab, 0.9)}</mesh>
        </>
      ) : (
        <mesh position={[0, up + 1.05, -0.04]} scale={[0.98, 0.78, 1.0]} castShadow><sphereGeometry args={[0.245, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62]} />{m(hair, 0.9)}</mesh>
      )}
      {cap && <mesh position={[0, up + 1.14, 0.02]} castShadow><sphereGeometry args={[0.25, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.42]} />{m(cap)}</mesh>}
      {onClick && (
        <mesh position={[0, 1.1, 0.1]}>
          <boxGeometry args={[1, 2.3, 1]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

/* ---------- props ---------- */
export function Stool({ at, color = "#c62f2f" }: { at: V3; color?: string }) {
  return (
    <group position={at}>
      <Cyl at={[0, 0.48, 0]} r={0.27} h={0.08} color={color} />
      {[[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]].map(([x, z], i) => <Cyl key={i} at={[x, 0.22, z]} r={0.025} h={0.44} color="#9aa0a6" metal={0.8} seg={8} />)}
    </group>
  );
}
export function RoundTable({ at }: { at: V3 }) {
  return (
    <group position={at}>
      <Cyl at={[0, 0.82, 0]} r={0.75} h={0.07} color="#efece6" rough={0.25} seg={32} />
      <Cyl at={[0, 0.77, 0]} r={0.77} h={0.04} color="#b3b7ba" metal={0.7} seg={32} />
      <Cyl at={[0, 0.4, 0]} r={0.06} h={0.8} color="#8f959a" metal={0.8} seg={10} />
      <Cyl at={[0, 0.03, 0]} r={0.32} h={0.05} color="#8f959a" metal={0.8} seg={20} />
    </group>
  );
}
export function Plant({ at, s = 1 }: { at: V3; s?: number }) {
  return (
    <group position={at} scale={s}>
      <Cyl at={[0, 0.3, 0]} r={0.28} r2={0.36} h={0.6} color="#a85a32" />
      {[[0, 0.95, 0, 0.42], [0.18, 1.2, 0.05, 0.3], [-0.18, 1.15, -0.05, 0.3], [0, 1.45, 0, 0.24]].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} castShadow><sphereGeometry args={[r, 12, 10]} /><meshStandardMaterial color={i % 2 ? "#3f9a52" : "#2f7d44"} roughness={0.9} /></mesh>
      ))}
    </group>
  );
}
export function WallFan({ at }: { at: V3 }) {
  return (
    <group position={at}>
      <Cyl at={[0, 0, 0]} r={0.12} h={0.3} color="#444" rot={[Math.PI / 2, 0, 0]} />
      {[0, 1, 2].map((i) => <Box key={i} at={[Math.cos((i * 2 * Math.PI) / 3) * 0.45, Math.sin((i * 2 * Math.PI) / 3) * 0.45, 0.2]} size={[0.5, 0.18, 0.03]} color="#d9d9d9" rot={[0, 0, (i * 2 * Math.PI) / 3]} />)}
    </group>
  );
}
export function Clock({ at }: { at: V3 }) {
  return (
    <group position={at}>
      <Cyl at={[0, 0, 0]} r={0.5} h={0.08} color="#faf7f0" rot={[Math.PI / 2, 0, 0]} seg={28} />
      <Cyl at={[0, 0, 0.0]} r={0.55} h={0.05} color="#222" rot={[Math.PI / 2, 0, 0]} seg={28} />
      <Box at={[0, 0.14, 0.07]} size={[0.04, 0.3, 0.02]} color="#111" />
      <Box at={[0.1, 0, 0.07]} size={[0.22, 0.04, 0.02]} color="#111" />
    </group>
  );
}
export function Window({ at, w = 2.2, h = 1.6, rotY = 0 }: { at: V3; w?: number; h?: number; rotY?: number }) {
  return (
    <group position={at} rotation={[0, rotY, 0]}>
      <Box at={[0, 0, 0]} size={[w + 0.2, h + 0.2, 0.08]} color="#f4f4f1" />
      <Box at={[0, 0, 0.03]} size={[w, h, 0.05]} color="#bfe4f6" glow="#8fcdee" />
      <Box at={[0, 0, 0.07]} size={[0.06, h, 0.03]} color="#f4f4f1" />
      <Box at={[0, 0, 0.07]} size={[w, 0.06, 0.03]} color="#f4f4f1" />
    </group>
  );
}

// A cut-away room: textured floor, back wall and left wall with skirting, windows and a door
export function Room({ w, d, kind, children }: { w: number; d: number; kind: "kopitiam" | "shop" | "office"; children?: ReactNode }) {
  const floorMap = kind === "kopitiam" ? tex("kopi", kopiTile, w * 1.1, d * 1.1) : kind === "shop" ? tex("shop", tiles("#eceae4", "#dcdad2"), w * 1.2, d * 1.2) : tex("office", carpet("#6f7b86", "#5b6772"), w / 1.2, d / 1.2);
  const wall = kind === "kopitiam" ? "#efe4c8" : kind === "shop" ? "#f5f3ee" : "#eef2f5";
  const lower = kind === "kopitiam" ? tex("subway-g", subway("#2f7d6a"), 6, 1) : kind === "shop" ? tex("sw-b", subway("#cfd9e3"), 6, 1) : null;
  return (
    <group>
      <Box at={[0, -0.1, 0]} size={[w, 0.2, d]} color="#ffffff" map={floorMap} rough={0.5} />
      <Box at={[0, 2.25, -d / 2]} size={[w, 4.5, 0.2]} color={wall} />
      <Box at={[-w / 2, 2.25, 0]} size={[0.2, 4.5, d]} color={wall} />
      {lower ? (
        <>
          <Box at={[0, 0.75, -d / 2 + 0.11]} size={[w, 1.5, 0.04]} color="#ffffff" map={lower} rough={0.3} />
          <Box at={[-w / 2 + 0.11, 0.75, 0]} size={[0.04, 1.5, d]} color="#ffffff" map={lower} rough={0.3} />
        </>
      ) : (
        <>
          <Box at={[0, 0.9, -d / 2 + 0.11]} size={[w, 1.8, 0.04]} color="#b6c0c9" />
          <Box at={[-w / 2 + 0.11, 0.9, 0]} size={[0.04, 1.8, d]} color="#b6c0c9" />
        </>
      )}
      <Box at={[0, 0.06, -d / 2 + 0.14]} size={[w, 0.12, 0.05]} color="#d8d2c4" />
      <Box at={[-w / 2 + 0.14, 0.06, 0]} size={[0.05, 0.12, d]} color="#d8d2c4" />
      <Window at={[-w / 2 + 0.12, 2.9, -d / 4]} rotY={Math.PI / 2} />
      <Window at={[-w / 2 + 0.12, 2.9, d / 5]} rotY={Math.PI / 2} />
      <Box at={[-w / 2 + 0.13, 1.1, d / 2 - 1.6]} size={[0.08, 2.2, 1.3]} color="#7a4a24" />
      <Box at={[-w / 2 + 0.18, 1.1, d / 2 - 1.6]} size={[0.04, 1.2, 0.8]} color="#bfe4f6" glow="#8fcdee" />
      <Box at={[-w / 2 + 0.2, 1.0, d / 2 - 1.1]} size={[0.08, 0.06, 0.2]} color="#c8ccd0" metal={0.8} />
      {children}
    </group>
  );
}

function Fit() {
  const { camera, size } = useThree();
  useEffect(() => {
    const a = size.width / size.height;
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = a >= 1.6 ? 32 : Math.min(75, 32 * Math.pow(1.6 / a, 0.9));
    cam.updateProjectionMatrix();
    cam.lookAt(0, 0.4, 0.3);
  }, [camera, size]);
  return null;
}

export function Stage({ children }: { children: ReactNode }) {
  return (
    <Canvas shadows dpr={[1, 1.5]} camera={{ position: [13.5, 14.5, 13.5], fov: 32, near: 0.1, far: 100 }}>
      <color attach="background" args={["#cfe8f2"]} />
      <hemisphereLight args={["#ffffff", "#bba98a", 1.0]} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[8, 14, 6]} intensity={2.1} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-camera-near={1} shadow-camera-far={40} shadow-bias={-0.0006} />
      <pointLight position={[0, 4.2, 0]} intensity={18} distance={20} color="#fff1d6" />
      <Fit />
      {children}
    </Canvas>
  );
}
