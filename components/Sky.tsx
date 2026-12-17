"use client";

import { useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

// 0 = bright day, 1 = deep night. Markers read this to glow at night.
export const sky = { night: 0, rain: 0, rainTarget: 0 };

const C = (h: string) => new THREE.Color(h);
const night = { amb: C("#6f8bd6"), ambI: 1.15, dir: C("#9bb4ff"), dirI: 0.7, bg: C("#0b1938") };
const day = { amb: C("#fff1d6"), ambI: 1.5, dir: C("#ffe2b0"), dirI: 1.9, bg: C("#a9d4ee") };
const dusk = { amb: C("#ffb27a"), dir: C("#ff9a5c"), bg: C("#d9784f") };
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// Changes lights, sky and fog by the in-game hour (0-24)
export default function Atmosphere({ hour }: { hour: RefObject<number> }) {
  const amb = useRef<THREE.AmbientLight>(null);
  const dir = useRef<THREE.DirectionalLight>(null);
  const scene = useThree((s) => s.scene);
  const tmp = useRef({ a: new THREE.Color(), d: new THREE.Color(), b: new THREE.Color() });
  useFrame(() => {
    const h = hour.current ?? 12;
    const sun = clamp(Math.sin((Math.PI * (h - 6)) / 12) * 1.7);
    const glow = clamp(1 - Math.abs(h - 18.4) / 1.5) + clamp(1 - Math.abs(h - 6.2) / 1.2);
    const k = clamp(glow) * 0.65;
    const { a, d, b } = tmp.current;
    a.lerpColors(night.amb, day.amb, sun).lerp(dusk.amb, k);
    d.lerpColors(night.dir, day.dir, sun).lerp(dusk.dir, k);
    b.lerpColors(night.bg, day.bg, sun).lerp(dusk.bg, k);
    if (amb.current) { amb.current.color.copy(a); amb.current.intensity = night.ambI + (day.ambI - night.ambI) * sun; }
    if (dir.current) { dir.current.color.copy(d); dir.current.intensity = night.dirI + (day.dirI - night.dirI) * sun; }
    sky.rain += (sky.rainTarget - sky.rain) * 0.02;
    b.lerp(C("#5d6878"), sky.rain * 0.55);
    if (amb.current) amb.current.intensity *= 1 - 0.22 * sky.rain;
    if (dir.current) dir.current.intensity *= 1 - 0.5 * sky.rain;
    scene.background = b;
    if (scene.fog) { (scene.fog as THREE.Fog).near = 100 - 45 * sky.rain; (scene.fog as THREE.Fog).far = 280 - 90 * sky.rain; }
    if (scene.fog) (scene.fog as THREE.Fog).color.copy(b);
    sky.night = 1 - sun;
  });
  return (
    <>
      <ambientLight ref={amb} intensity={1.5} />
      <directionalLight ref={dir} position={[30, 50, 20]} intensity={1.9} />
    </>
  );
}

let glow: THREE.CanvasTexture | null = null;
export function glowTexture() {
  if (!glow) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const grad = g.createRadialGradient(64, 64, 2, 64, 64, 62);
    grad.addColorStop(0, "rgba(255,230,160,1)");
    grad.addColorStop(0.35, "rgba(255,200,110,0.4)");
    grad.addColorStop(1, "rgba(255,190,90,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    glow = new THREE.CanvasTexture(c);
  }
  return glow;
}

// A soft light blob that only shows at night
export function Glow({ at, size, k = 1, color = "#ffffff" }: { at: [number, number, number]; size: number; k?: number; color?: string }) {
  const m = useRef<THREE.SpriteMaterial>(null);
  useFrame(() => { if (m.current) m.current.opacity = Math.min(1, sky.night * k); });
  return (
    <sprite position={at} scale={[size, size, 1]}>
      <spriteMaterial ref={m} map={glowTexture()} color={color} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0} />
    </sprite>
  );
}

// Falling rain around the camera, fades in and out with sky.rain
export function Rain() {
  const N = 1300;
  const ref = useRef<THREE.LineSegments>(null);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const a = new Float32Array(N * 6);
    for (let i = 0; i < N; i++) {
      const x = (Math.random() - 0.5) * 120, y = Math.random() * 40, z = (Math.random() - 0.5) * 120;
      a.set([x, y + 1.4, z, x + 0.25, y, z], i * 6);
    }
    g.setAttribute("position", new THREE.BufferAttribute(a, 3));
    return g;
  }, []);
  useFrame(({ camera }, dt) => {
    const l = ref.current;
    if (!l) return;
    l.visible = sky.rain > 0.03;
    if (!l.visible) return;
    (l.material as THREE.LineBasicMaterial).opacity = 0.55 * sky.rain;
    l.position.set(camera.position.x, 0, camera.position.z);
    const a = geo.attributes.position.array as Float32Array;
    for (let i = 0; i < N; i++) {
      let y = a[i * 6 + 4] - 48 * Math.min(dt, 0.05);
      if (y < 0) y += 40;
      a[i * 6 + 1] = y + 1.4;
      a[i * 6 + 4] = y;
    }
    geo.attributes.position.needsUpdate = true;
  });
  return (
    <lineSegments ref={ref} geometry={geo} frustumCulled={false} visible={false}>
      <lineBasicMaterial color="#cfe0ff" transparent opacity={0.5} depthWrite={false} />
    </lineSegments>
  );
}
