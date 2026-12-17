"use client";

import { useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { buildings, places } from "./City";

const blocked = (x: number, z: number) =>
  buildings.some((b) => Math.abs(x - b.x) < b.w / 2 + 0.6 && Math.abs(z - b.z) < b.d / 2 + 0.6);

export type Input = { x: number; y: number; yaw: number; keys: Set<string>; zoom: number; goto?: { x: number; z: number } };

const clamp = THREE.MathUtils.clamp;

export default function Player({ input, onNear }: { input: RefObject<Input>; onNear: (name: string) => void }) {
  const body = useRef<THREE.Group>(null);
  const leftLeg = useRef<THREE.Mesh>(null);
  const rightLeg = useRef<THREE.Mesh>(null);
  const near = useRef("");
  const walking = useRef(false);

  useFrame(({ camera, clock }, delta) => {
    const player = body.current;
    if (!player) return;
    const { keys, yaw, x, y, zoom, goto } = input.current;
    if (goto) {
      player.position.set(goto.x, 0, goto.z);
      input.current.goto = undefined;
    }
    const key = (a: string, b: string) => (keys.has(a) || keys.has(b) ? 1 : 0);

    // Combine keyboard and joystick
    let side = x + key("KeyD", "ArrowRight") - key("KeyA", "ArrowLeft");
    let ahead = y + key("KeyW", "ArrowUp") - key("KeyS", "ArrowDown");
    const length = Math.hypot(side, ahead);
    if (length > 1) {
      side /= length;
      ahead /= length;
    }

    // Move relative to where the camera is looking
    const dx = -Math.sin(yaw) * ahead + Math.cos(yaw) * side;
    const dz = -Math.cos(yaw) * ahead - Math.sin(yaw) * side;
    const step = 7 * Math.min(delta, 0.05);
    // Check each direction separately, so you slide along walls
    const nextX = clamp(player.position.x + dx * step, -79, 79);
    if (!blocked(nextX, player.position.z)) player.position.x = nextX;
    const nextZ = clamp(player.position.z + dz * step, -59, 59);
    if (!blocked(player.position.x, nextZ)) player.position.z = nextZ;

    const moving = length > 0.1;
    walking.current = moving;
    if (moving) player.rotation.y = Math.atan2(dx, dz);
    const swing = moving ? Math.sin(clock.elapsedTime * 10) * 0.6 : 0;
    if (leftLeg.current) leftLeg.current.rotation.x = swing;
    if (rightLeg.current) rightLeg.current.rotation.x = -swing;

    // Camera follows behind and stays out of the buildings
    const { position } = player;
    // High, angled camera that follows the player
    camera.position.set(position.x + Math.sin(yaw) * zoom, zoom * 1.1, position.z + Math.cos(yaw) * zoom);
    camera.lookAt(position.x, 0, position.z);

    const found = places.find(
      (p) => Math.hypot(position.x - p.x, position.z - p.z) < 6,
    );
    const name = found?.name ?? "";
    if (name !== near.current) {
      near.current = name;
      onNear(name);
    }
  });

  // One rounded body part
  const part = (at: [number, number, number], r: number, len: number, color: string) => (
    <mesh position={at}>
      <capsuleGeometry args={[r, len, 6, 12]} />
      <meshStandardMaterial color={color} roughness={0.8} />
    </mesh>
  );
  const ball = (at: [number, number, number], scale: [number, number, number], color: string) => (
    <mesh position={at} scale={scale}>
      <sphereGeometry args={[1, 20, 16]} />
      <meshStandardMaterial color={color} roughness={0.7} />
    </mesh>
  );
  const skin = "#b97f59";

  return (
    <group ref={body} position={[-56, 0, -7]} rotation-y={Math.PI / 2}>
      <mesh position-y={3.6} rotation-x={Math.PI} renderOrder={11}>
        <coneGeometry args={[0.5, 0.9, 4]} />
        <meshBasicMaterial color="#ffc933" depthTest={false} transparent />
      </mesh>
      <>
      {/* Legs and shoes swing from the hips */}
      {[leftLeg, rightLeg].map((leg, i) => (
        <group key={i} ref={leg} position={[i ? 0.16 : -0.16, 1.05, 0]}>
          {part([0, -0.45, 0], 0.13, 0.65, "#2d3a52")}
          {ball([0, -0.96, 0.07], [0.14, 0.09, 0.24], "#e8e6e1")}
        </group>
      ))}

      {/* Shirt, arms, hands and backpack */}
      <group scale={[1.2, 1, 0.75]}>{part([0, 1.43, 0], 0.26, 0.38, "#1f7f72")}</group>
      {[-0.42, 0.42].map((x) => (
        <group key={x}>
          {part([x, 1.45, 0], 0.085, 0.5, "#1f7f72")}
          {ball([x, 1.06, 0], [0.08, 0.11, 0.07], skin)}
        </group>
      ))}
      {ball([0, 1.45, -0.25], [0.25, 0.32, 0.14], "#3a3a42")}

      {/* Neck, head, hair and face */}
      {part([0, 1.89, 0], 0.08, 0.1, skin)}
      {ball([0, 2.14, 0], [0.22, 0.27, 0.23], skin)}
      {ball([0, 2.26, -0.045], [0.245, 0.19, 0.25], "#17110e")}
      {[-1, 1].map((s) => (
        <group key={s}>
          {ball([s * 0.08, 2.16, 0.212], [0.035, 0.022, 0.015], "#ffffff")}
          {ball([s * 0.08, 2.16, 0.226], [0.016, 0.018, 0.008], "#1b100b")}
          {ball([s * 0.08, 2.21, 0.213], [0.05, 0.01, 0.012], "#17110e")}
          {ball([s * 0.22, 2.13, 0], [0.035, 0.06, 0.04], skin)}
        </group>
      ))}
      {ball([0, 2.09, 0.228], [0.03, 0.045, 0.035], "#ad734f")}
      {ball([0, 2.01, 0.2], [0.065, 0.014, 0.016], "#8a4540")}
      </>
    </group>
  );
}
