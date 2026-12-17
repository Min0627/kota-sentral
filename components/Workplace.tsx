"use client";

import { useEffect, useMemo, useReducer, useRef, type ReactNode } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import * as THREE from "three";

export type V3 = [number, number, number];
export const rnd = (a: number, b: number) => Math.floor(Math.random() * (b - a + 1)) + a;
export const pick = <T,>(list: T[]) => list[rnd(0, list.length - 1)];
export const pill = "rounded-full border-2 border-white/30 bg-[#14455c] font-bold text-white shadow-lg";
export const gold = "rounded-2xl border-b-4 border-[#a86e00] bg-[#ffc933] px-5 py-3 font-bold text-[#4a2c00] disabled:opacity-40";
export const chip = "rounded-xl bg-[#24708f] px-3 py-2 font-bold text-white active:scale-95 disabled:opacity-40";

// All the changing data of a workplace lives in one object that handlers and timers edit directly
export function useSim<T>(init: () => T) {
  const ref = useRef<T | null>(null);
  if (ref.current === null) ref.current = init();
  const [, bump] = useReducer((x: number) => x + 1, 0);
  return [ref.current as T, bump as () => void] as const;
}

export function Box({ at, size, color, onClick, name, opacity }: { at: V3; size: V3; color: string; onClick?: () => void; name?: string; opacity?: number }) {
  return (
    <mesh position={at} name={name} onClick={onClick ? (e) => { e.stopPropagation(); onClick(); } : undefined}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.85} transparent={opacity !== undefined} opacity={opacity ?? 1} />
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
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [text, color, ink]);
  return (
    <sprite position={at} scale={[2 * scale, 0.5 * scale, 1]} renderOrder={10}>
      <spriteMaterial map={map} depthTest={false} transparent />
    </sprite>
  );
}

export function Figure({ at, shirt = "#1f7f72", skin = "#b97f59", sit, onClick, name }: { at: V3; shirt?: string; skin?: string; sit?: boolean; onClick?: () => void; name?: string }) {
  const y = sit ? -0.35 : 0;
  return (
    <group position={at} name={name} onClick={onClick ? (e) => { e.stopPropagation(); onClick(); } : undefined}>
      <mesh position={[0, 1.0 + y, 0]}>
        <capsuleGeometry args={[0.3, 0.75, 4, 10]} />
        <meshStandardMaterial color={shirt} />
      </mesh>
      <mesh position={[0, 1.85 + y, 0]}>
        <sphereGeometry args={[0.26, 14, 12]} />
        <meshStandardMaterial color={skin} />
      </mesh>
      <mesh position={[0, 1.98 + y, -0.03]} scale={[1, 0.6, 1]}>
        <sphereGeometry args={[0.27, 14, 12]} />
        <meshStandardMaterial color="#17110e" />
      </mesh>
      {!sit && [-0.15, 0.15].map((x) => (
        <mesh key={x} position={[x, 0.3, 0]}>
          <boxGeometry args={[0.22, 0.6, 0.25]} />
          <meshStandardMaterial color="#2d3a52" />
        </mesh>
      ))}
      {onClick && (
        <mesh position={[0, 1.1, 0]}>
          <boxGeometry args={[1, 2.3, 1]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

// A room with a back wall and a left wall, like a cut-away model
export function Room({ w, d, floor, wall, children }: { w: number; d: number; floor: string; wall: string; children?: ReactNode }) {
  return (
    <group>
      <Box at={[0, -0.1, 0]} size={[w, 0.2, d]} color={floor} />
      <Box at={[0, 2.25, -d / 2]} size={[w, 4.5, 0.2]} color={wall} />
      <Box at={[-w / 2, 2.25, 0]} size={[0.2, 4.5, d]} color={wall} />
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
    cam.lookAt(0, 0.8, 0);
  }, [camera, size]);
  return null;
}

export function Stage({ children }: { children: ReactNode }) {
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: [11, 12, 11], fov: 32, near: 0.1, far: 100 }}>
      <color attach="background" args={["#cfe8f2"]} />
      <ambientLight intensity={1.4} />
      <directionalLight position={[8, 14, 6]} intensity={1.8} />
      <Fit />
      {children}
    </Canvas>
  );
}
