"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import Street from "./Street";

export const places = [
  { name: "LRT Sentral", x: -65, z: -8, action: "Check trains", cost: 0, message: "Trains run on the elevated line. Rides are coming soon.", actionMs: "Semak tren", messageMs: "Tren bergerak di landasan tinggi. Perjalanan akan datang tidak lama lagi." },
  { name: "Bank & ATM", x: -15, z: -8, action: "Check balance", cost: 0, message: "Your balance is shown at the top.", actionMs: "Semak baki", messageMs: "Baki anda dipaparkan di bahagian atas." },
  { name: "Kedai 24J", x: 15, z: -8, action: "Buy a snack (RM4)", cost: 4, message: "You bought a snack and water. A little less hungry.", actionMs: "Beli snek (RM4)", messageMs: "Anda beli snek dan air. Kurang lapar sedikit." },
  { name: "Mamak Maju", x: -65, z: 8, action: "Eat nasi lemak (RM9)", cost: 9, message: "Nasi lemak and teh tarik. Sedap! Hunger and energy restored.", actionMs: "Makan nasi lemak (RM9)", messageMs: "Nasi lemak dan teh tarik. Sedap! Lapar dan tenaga dipulihkan." },
  { name: "Pejabat Akaun Maju", x: -25, z: -8, action: "Look around", cost: 0, message: "An accounting firm. Hired accountants work here.", actionMs: "Tinjau", messageMs: "Firma akaun. Akauntan yang diambil bekerja di sini." },
  { name: "Taman Sentral", x: 0, z: 8, action: "Rest 30 min", cost: 0, message: "You rest under the palms. Energy restored a bit.", actionMs: "Berehat 30 minit", messageMs: "Anda berehat di bawah pokok palma. Tenaga pulih sedikit." },
  { name: "Condo Lobby", x: 65, z: 8, action: "Sleep until morning", cost: 0, message: "Good morning! A new day begins.", actionMs: "Tidur sehingga pagi", messageMs: "Selamat pagi! Hari baharu bermula." },
];

const columns = [[-80, -50], [-30, 30], [50, 80]];
const rows = [[-56, -46], [-26, -10], [10, 26], [46, 56]];
const shopNames = ["Kopitiam Lim", "Nasi Kandar", "Klinik Sentral", "Dobi Express", "Butik Ayu", "Roti Bakar", "Gunting Rambut", "Telefon Murah", "Kedai Runcit"];
const colours = ["#f2c21b", "#17a673", "#f3efe4", "#e0607a", "#2f7fc1", "#d4492f"];

// Which sign goes on which building
const special: Record<string, string> = {
  "-65,-18": "LRT Sentral", "-15,-18": "Bank & ATM", "15,-18": "Kedai 24J", "-25,-18": "Pejabat Akaun Maju",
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
        <meshStandardMaterial map={wall} roughness={kind === "glass" ? 0.25 : 0.9} metalness={kind === "glass" ? 0.3 : 0} />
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
          <Box at={[0, 1.25, b.d / 2 - 1.27]} size={[8, 2.5, 0.05]} color="#22353f" />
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
function Mover({ z, start, speed, color, person }: { z: number; start: number; speed: number; color: string; person?: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    g.position.x += speed * Math.min(delta, 0.05);
    if (g.position.x > 85) g.position.x = -85;
    if (g.position.x < -85) g.position.x = 85;
  });
  return (
    <group ref={ref} position={[start, 0, z]}>
      {person ? (
        <group rotation-y={speed > 0 ? Math.PI / 2 : -Math.PI / 2}>
        <>
          <mesh position-y={0.9}>
            <capsuleGeometry args={[0.28, 1, 4, 10]} />
            <meshLambertMaterial color={color} />
          </mesh>
          <mesh position-y={1.95}>
            <sphereGeometry args={[0.24, 12, 10]} />
            <meshLambertMaterial color="#b97f59" />
          </mesh>
        </>
        </group>
      ) : (
        <>
          <Box at={[0, 0.7, 0]} size={[3.6, 0.7, 1.7]} color={color} />
          <Box at={[-0.2, 1.3, 0]} size={[2, 0.6, 1.6]} color="#2b3d48" />
          {[-1.2, 1.2].map((x) => (
            <Box key={x} at={[x, 0.35, 0]} size={[0.7, 0.7, 1.8]} color="#1a1a1e" />
          ))}
        </>
      )}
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
      {[-24, -14, -5, 6, 15, 24].map((x, i) => (
        <group key={x} position={[x, 0, i % 2 ? 14 : 22]}>
          <Box at={[0, 2.2, 0]} size={[0.35, 4.4, 0.35]} color="#7a5a3c" />
          <mesh position-y={4.8} scale={[2, 1.1, 2]}>
            <dodecahedronGeometry args={[1, 1]} />
            <meshLambertMaterial color="#2f7d3f" />
          </mesh>
        </group>
      ))}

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
        <Mover key={c} z={[-2.5, 2.5, -38.5, -33.5, 33.5, 38.5][i]} start={-60 + i * 25} speed={i % 2 ? -9 : 9} color={c} />
      ))}
      {Array.from({ length: 8 }, (_, i) => (
        <Mover key={i} person z={[-7.5, 7.5, -29, 29][i % 4]} start={-75 + i * 19} speed={i % 3 ? 1.6 : -1.4} color={["#c0485a", "#3b6ea5", "#f0ede4", "#6b4c9a", "#d9902f"][i % 5]} />
      ))}
    </>
  );
}
