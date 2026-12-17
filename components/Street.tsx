"use client";

import { useMemo } from "react";
import * as THREE from "three";

type V = [number, number, number];
const Box = ({ at, size, color }: { at: V; size: V; color: string }) => (
  <mesh position={at}>
    <boxGeometry args={size} />
    <meshLambertMaterial color={color} />
  </mesh>
);

function Palm({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position-y={3.5}>
        <cylinderGeometry args={[0.14, 0.26, 7, 8]} />
        <meshLambertMaterial color="#9b8c74" />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => (
        <group key={i} position-y={7} rotation-y={i * 0.7}>
          <mesh position={[1.3, i % 2 ? 0.1 : -0.4, 0]} rotation-z={i % 2 ? -0.1 : -0.5} scale={[1.6, 0.05, 0.3]}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshLambertMaterial color={i % 2 ? "#3f8f3a" : "#2c6e32"} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// Pavement stall with umbrella and fresh produce
function Stall({ x, z, color }: { x: number; z: number; color: string }) {
  return (
    <group position={[x, 0, z]}>
      <Box at={[0, 0.75, 0]} size={[2.2, 0.12, 1]} color="#a9825a" />
      <Box at={[0, 0.37, 0]} size={[2, 0.7, 0.1]} color="#4a4a4a" />
      {["#3f8f3a", "#d9412e", "#f0a020", "#6aa83a"].map((c, i) => (
        <mesh key={c} position={[-0.75 + i * 0.5, 0.95, 0]} scale={[0.24, 0.18, 0.4]}>
          <dodecahedronGeometry args={[1, 0]} />
          <meshLambertMaterial color={c} />
        </mesh>
      ))}
      <Box at={[0, 1.6, -0.3]} size={[0.06, 1.8, 0.06]} color="#cccccc" />
      <mesh position={[0, 2.6, -0.3]}>
        <coneGeometry args={[1.5, 0.5, 8]} />
        <meshLambertMaterial color={color} />
      </mesh>
    </group>
  );
}

function ParkedCar({ x, z, color }: { x: number; z: number; color: string }) {
  return (
    <group position={[x, 0, z]}>
      <Box at={[0, 0.6, 0]} size={[3.4, 0.6, 1.45]} color={color} />
      <Box at={[-0.2, 1.1, 0]} size={[1.9, 0.5, 1.38]} color="#2b3d48" />
      <Box at={[-0.2, 1.38, 0]} size={[1.7, 0.1, 1.4]} color={color} />
      {[-1.1, 1.1].map((w) => (
        <mesh key={w} position={[w, 0.32, 0]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.32, 0.32, 1.52, 12]} />
          <meshLambertMaterial color="#18181c" />
        </mesh>
      ))}
    </group>
  );
}

function Billboard({ x, text, color }: { x: number; text: string; color: string }) {
  const map = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 256;
    const c = canvas.getContext("2d")!;
    c.fillStyle = color;
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = "#ffffff";
    c.font = "bold 64px sans-serif";
    c.textAlign = "center";
    c.fillText(text, 256, 150);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [text, color]);
  return (
    <mesh position={[x, 13, 45]} rotation-y={Math.PI}>
      <planeGeometry args={[11, 5.5]} />
      <meshBasicMaterial map={map} fog={false} />
    </mesh>
  );
}

// Original landmark tower with setbacks and a spire
function Tower({ x, z, h, color }: { x: number; z: number; h: number; color: string }) {
  return (
    <group position={[x, 0, z]}>
      {[[6, 0.6, 0.3], [4.8, 0.25, 0.725], [3.4, 0.15, 0.925]].map(([r, part, mid]) => (
        <mesh key={r} position-y={h * mid}>
          <cylinderGeometry args={[r * 0.9, r, h * part, 10]} />
          <meshStandardMaterial color={color} metalness={0.4} roughness={0.3} flatShading />
        </mesh>
      ))}
      <Box at={[0, h + 5, 0]} size={[0.4, 10, 0.4]} color="#dfe6ea" />
    </group>
  );
}

const cars = ["#f2f2ee", "#22252b", "#b9bfc6", "#a3262f", "#2a5da8"];

export default function Street() {
  return (
    <>
      {[-70, -50, -28, -10, 10, 28, 50, 70].flatMap((x) => [<Palm key={`a${x}`} x={x} z={-6.2} />, <Palm key={`b${x}`} x={x} z={6.2} />])}
      {[-59, -55, -21, -7, 7, 21, 57].map((x, i) => (
        <ParkedCar key={x} x={x} z={i % 2 ? 4.3 : -4.3} color={cars[i % 5]} />
      ))}
      {[-47, -44, 46, 49].map((x, i) => (
        <Stall key={x} x={x} z={-7.4} color={["#8e44ad", "#d9412e", "#1f7f72", "#e0a42a"][i]} />
      ))}
      {/* Black and white kerbs */}
      {[-5, 5].flatMap((z) =>
        Array.from({ length: 58 }, (_, i) => {
          const x = -79 + i * 2.75;
          return Math.abs(Math.abs(x) - 40) < 5.5 ? null : <Box key={`${z},${i}`} at={[x, 0.08, z]} size={[2.75, 0.16, 0.3]} color={i % 2 ? "#f1f1ec" : "#26262a"} />;
        }),
      )}
      <Billboard x={-65} text="TEH AIS 1Q" color="#d6246e" />
      <Billboard x={0} text="KOTA FIBRE" color="#1f4fd1" />
      <Billboard x={65} text="SALE RAYA" color="#7b2fbf" />
      <Tower x={-22} z={-105} h={70} color="#9fb6c4" />
      <Tower x={6} z={-112} h={62} color="#5f9e9a" />
      {[-90, -68, -48, 34, 56, 82].map((x, i) => (
        <Tower key={x} x={x} z={-85 - (i % 3) * 8} h={26 + (i % 4) * 8} color={["#8aa0b0", "#c9b7a0", "#5d87a1"][i % 3]} />
      ))}
    </>
  );
}
