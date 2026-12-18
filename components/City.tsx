"use client";

import { Suspense, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import Street from "./Street";
import { Glow, sky } from "./Sky";
import Model from "./Model";

const M = "/models/city/";
const V = "/models/city/vehicles/";

export const places = [
  { name: "LRT Sentral", x: -65, z: -8, action: "Check trains", cost: 0, message: "Trains run on the elevated line. Rides are coming soon.", actionMs: "Semak tren", messageMs: "Tren bergerak di landasan tinggi. Perjalanan akan datang tidak lama lagi." },
  { name: "Bank & ATM", x: -15, z: -8, action: "Check balance", cost: 0, message: "Your balance is shown at the top.", actionMs: "Semak baki", messageMs: "Baki anda dipaparkan di bahagian atas." },
  { name: "Kedai 24J", x: 15, z: -8, action: "Buy a snack (RM4)", cost: 4, message: "You bought a snack and water. A little less hungry.", actionMs: "Beli snek (RM4)", messageMs: "Anda beli snek dan air. Kurang lapar sedikit." },
  { name: "Mamak Maju", x: -65, z: 8, action: "Eat nasi lemak (RM9)", cost: 9, message: "Nasi lemak and teh tarik. Sedap! Hunger and energy restored.", actionMs: "Makan nasi lemak (RM9)", messageMs: "Nasi lemak dan teh tarik. Sedap! Lapar dan tenaga dipulihkan." },
  { name: "Pejabat Akaun Maju", x: -25, z: -8, action: "Look around", cost: 0, message: "An accounting firm. Hired accountants work here.", actionMs: "Tinjau", messageMs: "Firma akaun. Akauntan yang diambil bekerja di sini." },
  { name: "Sekolah Sentral", x: 25, z: -8, action: "Look around", cost: 0, message: "A primary school. Teachers work here.", actionMs: "Tinjau", messageMs: "Sekolah rendah. Guru bekerja di sini." },
  { name: "Klinik Sentral", x: -5, z: -8, action: "Look around", cost: 0, message: "A health clinic. Nurses work here.", actionMs: "Tinjau", messageMs: "Klinik kesihatan. Jururawat bekerja di sini." },
  { name: "Taman Sentral", x: 0, z: 8, action: "Rest 30 min", cost: 0, message: "You rest under the palms. Energy restored a bit.", actionMs: "Berehat 30 minit", messageMs: "Anda berehat di bawah pokok palma. Tenaga pulih sedikit." },
  { name: "Condo Lobby", x: 65, z: 8, action: "Sleep until morning", cost: 0, message: "Good morning! A new day begins.", actionMs: "Tidur sehingga pagi", messageMs: "Selamat pagi! Hari baharu bermula." },
];

const columns = [[-80, -50], [-30, 30], [50, 80]];
const rows = [[-56, -46], [-26, -10], [10, 26], [46, 56]];
const shopNames = ["Kopitiam Lim", "Nasi Kandar", "Klinik Sentral", "Dobi Express", "Butik Ayu", "Roti Bakar", "Gunting Rambut", "Telefon Murah", "Kedai Runcit"];
const colours = ["#f2c21b", "#17a673", "#f3efe4", "#e0607a", "#2f7fc1", "#d4492f"];

// Which sign goes on which building
const special: Record<string, string> = {
  "-65,-18": "LRT Sentral", "-15,-18": "Bank & ATM", "15,-18": "Kedai 24J", "-25,-18": "Pejabat Akaun Maju", "25,-18": "Sekolah Sentral", "-5,-18": "Klinik Sentral",
  "-65,18": "Mamak Maju", "65,18": "Condo Lobby",
};

// Every building. The player and camera cannot pass through them.
export const buildings = rows.flatMap(([z1, z2], r) =>
  columns.flatMap(([x1, x2], c) => {
    if (r === 2 && c === 1) return []; // the park
    return Array.from({ length: (x2 - x1) / 10 }, (_, i) => {
      const x = x1 + 5 + i * 10;
      const z = (z1 + z2) / 2;
      const n = r * 17 + c * 7 + i * 3;
      const tall = r === 3 || special[`${x},${z}`] === "Condo Lobby";
      return { x, z, w: 9.8, d: z2 - z1, h: tall ? 13 + (n % 3) * 3 : 7 + (n % 3) * 1.5, color: colours[n % colours.length], name: special[`${x},${z}`] ?? shopNames[n % shopNames.length], tall };
    });
  }),
);

function texture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function Box({ at, size, color }: { at: [number, number, number]; size: [number, number, number]; color: string }) {
  return (
    <mesh position={at}>
      <boxGeometry args={size} />
      <meshLambertMaterial color={color} />
    </mesh>
  );
}

// Wall paintings are made once and shared between buildings
const cache = new Map<string, THREE.CanvasTexture>();

function facade(kind: "shop" | "condo" | "glass", color: string) {
  const key = kind + color;
  const saved = cache.get(key);
  if (saved) return saved;
  const t = texture(256, 256, (c) => {
    const rect = (fill: string | CanvasGradient, x: number, y: number, w: number, h: number) => {
      c.fillStyle = fill;
      c.fillRect(x, y, w, h);
    };
    const sky = c.createLinearGradient(0, 0, 256, 256);
    sky.addColorStop(0, "#a9c6d4");
    sky.addColorStop(0.45, "#3f6478");
    sky.addColorStop(1, "#1d3442");
    rect(color, 0, 0, 256, 256);
    // Weathered plaster
    for (let i = 0; i < 1800; i++) rect(i % 2 ? "rgba(0,0,0,.07)" : "rgba(255,255,255,.07)", (i * 89) % 256, (i * 53 + (i % 11) * 23) % 256, 3, 3);
    if (kind === "glass") {
      rect(sky, 0, 0, 256, 256);
      for (let x = 0; x < 256; x += 43) rect("#c5ced2", x, 0, 3, 256);
      rect("#8f9ca3", 0, 222, 256, 34);
      return;
    }
    if (kind === "shop") {
      rect("#f7f3e8", 0, 0, 256, 16);
      for (const x of [22, 101, 180]) {
        c.fillStyle = "#f7f3e8";
        c.beginPath();
        c.arc(x + 27, 82, 36, Math.PI, 0);
        c.fill();
        rect("#f7f3e8", x - 9, 82, 72, 142);
        c.fillStyle = sky;
        c.beginPath();
        c.arc(x + 27, 82, 27, Math.PI, 0);
        c.fill();
        rect("#6d4b32", x, 86, 54, 130);
        for (let y = 92; y < 212; y += 9) rect("#c9a57c", x + 4, y, 46, 3);
        rect("#f7f3e8", x + 25, 86, 4, 130);
      }
      return;
    }
    for (const x of [18, 144]) {
      rect("rgba(0,0,0,.25)", x - 8, 40, 110, 10); // shade under the ledge
      rect("#f1ede3", x - 10, 32, 114, 10);
      rect("#e4e0d6", x - 4, 52, 102, kind === "condo" ? 196 : 150);
      rect(sky, x, 56, 94, kind === "condo" ? 188 : 142);
      for (const dx of [0, 30, 61, 91]) rect("#e4e0d6", x + dx, 56, 3, kind === "condo" ? 188 : 142);
      rect("#e4e0d6", x, 90, 94, 3);
      rect("rgba(70,55,40,.2)", x + 8, 206, 6, 44); // rain stains
      rect("rgba(70,55,40,.14)", x + 76, 206, 9, 34);
    }
  });
  t.anisotropy = 8;
  cache.set(key, t);
  return t;
}

// Which windows are lit at night: drawn on a black map that glows when it gets dark
function facadeLit(kind: "shop" | "condo" | "glass", color: string) {
  const key = "lit" + kind + color;
  const saved = cache.get(key);
  if (saved) return saved;
  let seed = [...key].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const warm = ["#ffd58a", "#ffe9b8", "#ffc46b", "#a9d4ff"];
  const t = texture(256, 256, (c) => {
    c.fillStyle = "#000";
    c.fillRect(0, 0, 256, 256);
    if (kind === "glass") {
      for (let x = 0; x < 256; x += 43) for (let y = 0; y < 222; y += 32) if (rand() < 0.5) { c.fillStyle = warm[Math.floor(rand() * 4)]; c.fillRect(x + 5, y + 3, 34, 26); }
    } else if (kind === "shop") {
      for (const x of [22, 101, 180]) if (rand() < 0.65) {
        c.fillStyle = warm[Math.floor(rand() * 3)];
        c.fillRect(x + 4, 92, 46, 120);
        c.fillStyle = "#000";
        for (let y = 92; y < 212; y += 9) c.fillRect(x + 4, y, 46, 3);
      }
    } else {
      for (const x of [18, 144]) for (const dx of [0, 30, 61]) for (const [y, h] of [[56, 34], [93, kind === "condo" ? 150 : 105]]) if (rand() < 0.45) { c.fillStyle = warm[Math.floor(rand() * 4)]; c.fillRect(x + dx + 3, y, 26, h); }
    }
  });
  cache.set(key, t);
  return t;
}

function ShopGlass({ at }: { at: [number, number, number] }) {
  const m = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(() => { if (m.current) m.current.emissiveIntensity = sky.night * 0.9; });
  return (
    <mesh position={at}>
      <boxGeometry args={[8, 2.5, 0.05]} />
      <meshStandardMaterial ref={m} color="#22353f" emissive="#ffcf86" emissiveIntensity={0} />
    </mesh>
  );
}

function Building({ b }: { b: (typeof buildings)[number] }) {
  const condo = b.name === "Condo Lobby";
  const kind = condo ? "condo" : b.tall ? "glass" : "shop";
  const floors = Math.max(1, Math.round((b.h - 3.4) / 3.3));
  const upper = b.h - 3.4;
  const wall = useMemo(() => {
    const t = facade(kind, b.color).clone();
    t.repeat.set(kind === "glass" ? 3 : kind === "shop" ? 1 : 2, floors);
    return t;
  }, [kind, b.color, floors]);
  const lit = useMemo(() => {
    const t = facadeLit(kind, b.color).clone();
    t.repeat.set(kind === "glass" ? 3 : kind === "shop" ? 1 : 2, floors);
    return t;
  }, [kind, b.color, floors]);
  const wallMat = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(() => {
    if (wallMat.current) wallMat.current.emissiveIntensity = Math.min(1.4, sky.night * 1.5);
  });
  const sign = useMemo(
    () =>
      texture(512, 96, (c) => {
        c.fillStyle = ["#14213D", "#8f1d2c", "#0b6b5e", "#f0b429"][b.name.length % 4];
        c.fillRect(0, 0, 512, 96);
        c.fillStyle = b.name.length % 4 === 3 ? "#14213D" : "#ffffff";
        c.font = "bold 54px sans-serif";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(b.name, 256, 50);
      }),
    [b.name],
  );
  return (
    <group position={[b.x, 0, b.z]}>
      {/* Upper floors hang over the five-foot way */}
      <mesh position-y={3.4 + upper / 2}>
        <boxGeometry args={[b.w, upper, b.d]} />
        <meshStandardMaterial ref={wallMat} map={wall} emissiveMap={lit} emissive="#ffffff" emissiveIntensity={0} roughness={kind === "glass" ? 0.25 : 0.9} metalness={kind === "glass" ? 0.3 : 0} />
      </mesh>
      {/* Ledges or balconies on every floor */}
      {Array.from({ length: floors }, (_, i) => (
        <group key={i} position-y={3.4 + (i * upper) / floors}>
          <Box at={[0, 0.05, 0]} size={[b.w + 0.1, 0.2, b.d + (condo ? 1.4 : 0.35)]} color="#e8e4da" />
          {condo && [1, -1].map((s) => <Box key={s} at={[0, 0.65, s * (b.d / 2 + 0.65)]} size={[b.w, 0.9, 0.08]} color="#6f8792" />)}
        </group>
      ))}
      {/* Ground floor, set back from the pavement */}
      <Box at={[0, 1.7, 0]} size={[b.w - 0.1, 3.4, b.d - 2.6]} color="#5b5750" />
      {[1, -1].map((s) => (
        <group key={s} rotation-y={s > 0 ? 0 : Math.PI}>
          <ShopGlass at={[0, 1.25, b.d / 2 - 1.27]} />
          {[-4, -1.35, 1.35, 4].map((x) => (
            <Box key={x} at={[x, 1.25, b.d / 2 - 1.22]} size={[0.1, 2.5, 0.08]} color="#c9ced0" />
          ))}
          {[-4.65, 4.65].map((x) => (
            <Box key={x} at={[x, 1.7, b.d / 2 - 0.25]} size={[0.45, 3.4, 0.45]} color="#e8e4da" />
          ))}
          <mesh position={[0, 3.45, b.d / 2 + 0.3]}>
            <planeGeometry args={[8.6, 1.15]} />
            <meshBasicMaterial map={sign} />
          </mesh>
        </group>
      ))}
      {/* Roof */}
      {kind === "shop" ? (
        <>
          {[1, -1].map((s) => (
            <group key={`g${s}`} position={[0, b.h, s * (b.d / 2)]}>
              <Box at={[0, 0.5, 0]} size={[b.w - 0.4, 1, 0.3]} color={b.color} />
              <Box at={[0, 1.05, 0]} size={[b.w - 0.2, 0.18, 0.45]} color="#f7f3e8" />
              <mesh position-y={1.1} scale={[1, 0.55, 1]}>
                <circleGeometry args={[2.4, 24, 0, Math.PI]} />
                <meshStandardMaterial color="#f7f3e8" side={THREE.DoubleSide} />
              </mesh>
            </group>
          ))}
          {[1, -1].map((s) => (
            <mesh key={s} position={[0, b.h + 0.75, (s * b.d) / 4]} rotation-x={s * 0.19}>
              <boxGeometry args={[b.w + 0.1, 0.18, b.d / 2 + 0.6]} />
              <meshStandardMaterial color="#9c4a35" />
            </mesh>
          ))}
        </>
      ) : (
        <>
          <Box at={[0, b.h + 0.4, 0]} size={[b.w + 0.2, 0.8, b.d + 0.2]} color="#c9c6bd" />
          <Box at={[-2, b.h + 1.8, 0]} size={[3, 2, 3]} color="#9aa0a3" />
        </>
      )}
    </group>
  );
}

// Cars and people that keep moving along one line
function Mover({ z, start, speed, color, person, i = 0, model, k = 1.3 }: { z: number; start: number; speed: number; color: string; person?: boolean; i?: number; model?: string; k?: number }) {
  const ref = useRef<THREE.Group>(null);
  const legL = useRef<THREE.Group>(null);
  const legR = useRef<THREE.Group>(null);
  const bob = useRef<THREE.Group>(null);
  useFrame(({ clock }, delta) => {
    const g = ref.current;
    if (!g) return;
    g.position.x += speed * Math.min(delta, 0.05);
    if (g.position.x > 85) g.position.x = -85;
    if (g.position.x < -85) g.position.x = 85;
    if (person && legL.current && legR.current && bob.current) {
      const w = Math.sin(clock.elapsedTime * 6 + i * 1.7) * 0.55;
      legL.current.rotation.x = w;
      legR.current.rotation.x = -w;
      bob.current.position.y = Math.abs(w) * 0.06;
    }
  });
  const skin = ["#b97f59", "#8d5a3b", "#e0b48a", "#a96f4a"][i % 4];
  const dir = speed > 0 ? 1 : -1;
  return (
    <group ref={ref} position={[start, 0, z]}>
      {person ? (
        <group rotation-y={speed > 0 ? Math.PI / 2 : -Math.PI / 2}>
          <group ref={bob}>
            <mesh position-y={1.35} scale={[1, 1, 0.72]}>
              <capsuleGeometry args={[0.27, 0.5, 4, 10]} />
              <meshLambertMaterial color={color} />
            </mesh>
            <mesh position-y={2.02}>
              <sphereGeometry args={[0.22, 12, 10]} />
              <meshLambertMaterial color={skin} />
            </mesh>
            <mesh position={[0, 2.1, -0.03]} scale={[1, i % 3 === 0 ? 1.15 : 0.75, 1]}>
              <sphereGeometry args={[0.235, 12, 10, 0, Math.PI * 2, 0, i % 3 === 0 ? Math.PI * 0.85 : Math.PI * 0.55]} />
              <meshLambertMaterial color={i % 3 === 0 ? ["#7a3f7a", "#2f6f8f", "#8f1d2c"][i % 3 + (i % 2)] ?? "#7a3f7a" : "#17110e"} />
            </mesh>
            {[legL, legR].map((r, k) => (
              <group key={k} ref={r} position={[0, 0.95, k ? 0.12 : -0.12]}>
                <mesh position-y={-0.45}>
                  <boxGeometry args={[0.2, 0.95, 0.2]} />
                  <meshLambertMaterial color="#2d3a52" />
                </mesh>
              </group>
            ))}
          </group>
        </group>
      ) : (
        <>
          {model ? (
            <Suspense fallback={null}>
              <Model file={model} rot={dir > 0 ? Math.PI / 2 : -Math.PI / 2} scale={k} />
            </Suspense>
          ) : (
            <>
              <Box at={[0, 0.7, 0]} size={[3.6, 0.7, 1.7]} color={color} />
              <Box at={[-0.2, 1.3, 0]} size={[2, 0.6, 1.6]} color="#2b3d48" />
              {[-1.2, 1.2].map((x) => (
                <Box key={x} at={[x, 0.35, 0]} size={[0.7, 0.7, 1.8]} color="#1a1a1e" />
              ))}
            </>
          )}
          {[-0.55, 0.55].map((zz) => (
            <group key={zz}>
              <mesh position={[dir * 1.81, 0.75, zz]}><boxGeometry args={[0.06, 0.22, 0.3]} /><meshBasicMaterial color="#fff6c4" /></mesh>
              <mesh position={[-dir * 1.81, 0.75, zz]}><boxGeometry args={[0.06, 0.2, 0.3]} /><meshBasicMaterial color="#ff3b3b" /></mesh>
            </group>
          ))}
          <Glow at={[dir * 3.2, 0.7, 0]} size={5} k={0.9} />
        </>
      )}
    </group>
  );
}

// Street lamps standing at the kerb of every road
const lampSpots: [number, number][] = [];
for (const zc of [-36, 0, 36]) for (const side of [-4.4, 4.4]) for (let x = -78; x <= 78; x += 13) if (Math.abs(Math.abs(x) - 40) > 7) lampSpots.push([x, zc + side]);
for (const xc of [-40, 40]) for (const side of [-4.4, 4.4]) for (let z = -60; z <= 60; z += 13) if (![-36, 0, 36].some((r) => Math.abs(z - r) < 7)) lampSpots.push([xc + side, z]);

function Lamp({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <Box at={[0, 3, 0]} size={[0.16, 6, 0.16]} color="#3b3f46" />
      <Box at={[0, 6.05, 0]} size={[0.9, 0.12, 0.4]} color="#3b3f46" />
      <mesh position={[0, 5.95, 0]}><boxGeometry args={[0.7, 0.1, 0.3]} /><meshBasicMaterial color="#fff0c4" /></mesh>
      <Glow at={[0, 5.9, 0]} size={6} k={1} />
      <Glow at={[0, 0.2, 0]} size={13} k={0.55} color="#ffd9a0" />
    </group>
  );
}

export default function City() {
  return (
    <>
      <color attach="background" args={["#a9d4ee"]} />
      <fog attach="fog" args={["#a9d4ee", 100, 280]} />
      {/* Everything that is not a pavement block is road */}
      <Box at={[0, -0.55, 0]} size={[200, 1, 140]} color="#44474f" />
      {[[-90, -45], [-35, 35], [45, 90]].flatMap(([x1, x2]) =>
        [[-66, -41], [-31, -5], [5, 31], [41, 66]].map(([z1, z2]) => (
          <Box key={`${x1},${z1}`} at={[(x1 + x2) / 2, -0.04, (z1 + z2) / 2]} size={[x2 - x1, 0.1, z2 - z1]} color="#bd9482" />
        )),
      )}
      {[-36, 0, 36].flatMap((z) =>
        Array.from({ length: 28 }, (_, i) => (
          <Box key={`${z},${i}`} at={[-81 + i * 6, 0, z]} size={[2.5, 0.02, 0.2]} color="#f4f1e8" />
        )),
      )}
      <Street />
      {buildings.map((b) => (
        <Building key={`${b.x},${b.z}`} b={b} />
      ))}

      {/* Park */}
      <Box at={[0, 0.03, 18]} size={[58, 0.06, 18]} color="#5a9e4b" />
      <Suspense fallback={null}>
        {[-24, -14, -5, 6, 15, 24].map((x, i) => (
          <Model key={x} file={M + (i % 2 ? "grass-trees-tall.glb" : "grass-trees.glb")} at={[x, 0.02, i % 2 ? 14 : 22]} scale={6} />
        ))}
        <Model file={M + "pavement-fountain.glb"} at={[0, 0.02, 18]} scale={7} />
      </Suspense>

      {/* LRT line behind the back row of shops */}
      <Box at={[0, 16, -62]} size={[180, 0.6, 2.6]} color="#c7c4ba" />
      {[-70, -55, -25, -10, 10, 25, 55, 70].map((x) => (
        <Box key={x} at={[x, 7.9, -62]} size={[0.8, 15.8, 0.8]} color="#b5b2a8" />
      ))}
      <group position-y={16}>
        {[0, 7.5, 15].map((x) => (
          <Mover key={x} z={-62} start={x} speed={12} color="#D93A4A" />
        ))}
      </group>

      {["#e9e9e6", "#b02a35", "#2a5da8", "#e0a42a", "#777f88", "#1f7f72"].map((c, i) => (
        <Mover key={c} z={[-2.5, 2.5, -38.5, -33.5, 33.5, 38.5][i]} start={-60 + i * 25} speed={i % 2 ? -9 : 9} color={c} model={V + ["vehicle-truck-yellow", "vehicle-truck-red", "vehicle-truck-green", "vehicle-truck-purple", "vehicle-truck-yellow", "vehicle-truck-red"][i] + ".glb"} />
      ))}
      {/* Motorcycles weave between the cars */}
      {[0, 1, 2, 3, 4].map((i) => (
        <Mover key={`m${i}`} z={[-0.2, 0.2, -36.2, 35.8, 36.2][i]} start={-70 + i * 33} speed={i % 2 ? -13 : 13} color="#444" model={V + "vehicle-motorcycle.glb"} k={1.15} />
      ))}
      {Array.from({ length: 16 }, (_, i) => (
        <Mover key={i} i={i} person z={[-7.5, 7.5, -29, 29][i % 4] + (i > 7 ? (i % 2 ? 0.9 : -0.9) : 0)} start={-80 + i * 10} speed={i % 3 ? 1.6 + (i % 4) * 0.2 : -1.4 - (i % 3) * 0.2} color={["#c0485a", "#3b6ea5", "#f0ede4", "#6b4c9a", "#d9902f", "#1f7f72"][i % 6]} />
      ))}
      {lampSpots.map(([x, z]) => <Lamp key={`${x},${z}`} x={x} z={z} />)}
    </>
  );
}
