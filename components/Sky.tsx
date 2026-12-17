"use client";

import { useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

// 0 = bright day, 1 = deep night. Markers read this to glow at night.
export const sky = { night: 0 };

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
    scene.background = b;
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
