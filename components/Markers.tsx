"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { places } from "./City";

export const icons: Record<string, string> = {
  "LRT Sentral": "🚆", "Bank & ATM": "🏧", "Kedai 24J": "🛒", "Pejabat Akaun Maju": "🏢",
  "Mamak Maju": "☕", "Taman Sentral": "🌳", "Condo Lobby": "🏠",
};

// A round yellow icon with a name tag, floating above each place
function Marker({ name, x, z }: { name: string; x: number; z: number }) {
  const map = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 200;
    const c = canvas.getContext("2d")!;
    c.fillStyle = "#ffc933";
    c.strokeStyle = "#ffffff";
    c.lineWidth = 8;
    c.beginPath();
    c.arc(160, 62, 54, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "58px sans-serif";
    c.fillText(icons[name], 160, 66);
    c.fillStyle = "#14455c";
    c.beginPath();
    c.roundRect(10, 128, 300, 62, 31);
    c.fill();
    c.fillStyle = "#ffffff";
    c.font = "bold 34px sans-serif";
    c.fillText(name, 160, 161);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [name]);
  return (
    <sprite position={[x, 7, z]} scale={[0.13, 0.081, 1]} renderOrder={10}>
      <spriteMaterial map={map} sizeAttenuation={false} depthTest={false} fog={false} />
    </sprite>
  );
}

export default function Markers() {
  return (
    <>
      {places.map((p) => (
        <Marker key={p.name} name={p.name} x={p.x} z={p.z} />
      ))}
    </>
  );
}
