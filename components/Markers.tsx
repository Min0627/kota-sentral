"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { places } from "./City";
import { sky } from "./Sky";

export const icons: Record<string, string> = {
  "LRT Sentral": "🚆", "Bank & ATM": "🏧", "Kedai 24J": "🛒", "Pejabat Akaun Maju": "🏢",
  "Mamak Maju": "☕", "Taman Sentral": "🌳", "Condo Lobby": "🏠",
};

let glowTex: THREE.CanvasTexture | null = null;
function glowTexture() {
  if (!glowTex) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0, "rgba(255,214,120,0.95)");
    grad.addColorStop(0.45, "rgba(255,190,80,0.35)");
    grad.addColorStop(1, "rgba(255,190,80,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    glowTex = new THREE.CanvasTexture(c);
  }
  return glowTex;
}

// Yellow round icon with a dark name tag, a warm light pool on the ground, and optional hint arrow or alert badge
function Marker({ name, x, z, hint, badge, labels }: { name: string; x: number; z: number; hint: boolean; badge: boolean; labels: boolean }) {
  const map = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 360;
    canvas.height = 240;
    const c = canvas.getContext("2d")!;
    c.textAlign = "center";
    c.textBaseline = "middle";
    if (hint) {
      c.fillStyle = "#ffc933";
      c.beginPath();
      c.moveTo(160, 40);
      c.lineTo(132, 6);
      c.lineTo(188, 6);
      c.closePath();
      c.fill();
    }
    c.shadowColor = "rgba(0,0,0,0.45)";
    c.shadowBlur = 14;
    c.fillStyle = "#ffc933";
    c.strokeStyle = "#ffe9a8";
    c.lineWidth = 7;
    c.beginPath();
    c.arc(180, 100, 56, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.shadowBlur = 0;
    c.font = "60px sans-serif";
    c.fillStyle = "#4a2c00";
    c.fillText(icons[name] ?? "📍", 180, 106);
    if (badge) {
      c.fillStyle = "#e5392f";
      c.strokeStyle = "#ffffff";
      c.lineWidth = 5;
      c.beginPath();
      c.arc(232, 52, 20, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = "#ffffff";
      c.font = "bold 28px sans-serif";
      c.fillText("!", 232, 54);
    }
    if (labels) {
      c.font = "800 34px 'Baloo 2', 'Nunito', sans-serif";
      const w = Math.min(340, c.measureText(name).width + 56);
      c.fillStyle = "#12324e";
      c.strokeStyle = "#3a6f90";
      c.lineWidth = 4;
      c.beginPath();
      c.roundRect(180 - w / 2, 172, w, 56, 28);
      c.fill();
      c.stroke();
      c.fillStyle = "#ffffff";
      c.fillText(name, 180, 202, w - 24);
    }
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [name, hint, badge, labels]);
  const icon = useRef<THREE.Sprite>(null);
  const pool = useRef<THREE.SpriteMaterial>(null);
  const light = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    if (icon.current) icon.current.position.y = 7 + (hint ? Math.abs(Math.sin(clock.elapsedTime * 4)) * 0.8 : Math.sin(clock.elapsedTime * 1.6 + x) * 0.12);
    if (pool.current) pool.current.opacity = 0.35 + sky.night * 0.65;
    if (light.current) light.current.intensity = sky.night * 55;
  });
  return (
    <>
      <sprite ref={icon} position={[x, 7, z]} scale={[0.15, 0.1, 1]} renderOrder={10}>
        <spriteMaterial map={map} sizeAttenuation={false} depthTest={false} fog={false} transparent />
      </sprite>
      <sprite position={[x, 0.25, z + 2]} scale={[16, 16, 1]}>
        <spriteMaterial ref={pool} map={glowTexture()} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <pointLight ref={light} position={[x, 5, z + 4]} color="#ffc873" distance={32} intensity={0} />
    </>
  );
}

export default function Markers({ hint = "", badge = "", labels = true }: { hint?: string; badge?: string; labels?: boolean }) {
  return (
    <>
      {places.map((p) => (
        <Marker key={p.name} name={p.name} x={p.x} z={p.z} hint={hint === p.name} badge={badge === p.name} labels={labels} />
      ))}
    </>
  );
}
