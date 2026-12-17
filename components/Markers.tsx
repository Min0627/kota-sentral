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
    const accent = ({ "LRT Sentral": "#ffb347", "Bank & ATM": "#7ab8ff", "Kedai 24J": "#3ee6b0", "Pejabat Akaun Maju": "#b99bff", "Mamak Maju": "#ff8a5c", "Taman Sentral": "#7ddc6a", "Condo Lobby": "#ff7aa8" } as Record<string, string>)[name] ?? "#3ee6b0";
    if (hint) {
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.moveTo(180, 52);
      c.lineTo(156, 16);
      c.lineTo(204, 16);
      c.closePath();
      c.fill();
    }
    // rounded-square glass badge with a coloured ring (a map pin), not a yellow circle
    c.shadowColor = "rgba(0,0,0,0.5)";
    c.shadowBlur = 16;
    c.fillStyle = "#12151c";
    c.beginPath();
    c.roundRect(132, 56, 96, 96, 26);
    c.fill();
    c.shadowBlur = 0;
    c.strokeStyle = accent;
    c.lineWidth = 7;
    c.stroke();
    c.beginPath();
    c.moveTo(166, 152);
    c.lineTo(180, 170);
    c.lineTo(194, 152);
    c.closePath();
    c.fillStyle = accent;
    c.fill();
    c.font = "50px sans-serif";
    c.fillStyle = "#ffffff";
    c.fillText(icons[name] ?? "📍", 180, 106);
    if (badge) {
      c.fillStyle = "#ff6b6b";
      c.beginPath();
      c.arc(226, 62, 17, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#ffffff";
      c.font = "bold 24px sans-serif";
      c.fillText("!", 226, 64);
    }
    if (labels) {
      c.font = "700 28px 'Space Grotesk', system-ui, sans-serif";
      const w = Math.min(340, c.measureText(name).width + 50);
      c.fillStyle = "rgba(18,21,28,0.92)";
      c.beginPath();
      c.roundRect(180 - w / 2, 184, w, 44, 12);
      c.fill();
      c.fillStyle = accent;
      c.fillRect(180 - w / 2 + 12, 198, 8, 16);
      c.fillStyle = "#ffffff";
      c.fillText(name, 190, 207, w - 44);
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
