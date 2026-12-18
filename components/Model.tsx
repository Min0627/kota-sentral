"use client";

import { useMemo } from "react";
import { useLoader } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as THREE from "three";

// Loads a .glb model from the public folder and places it in the scene.
// Example: <Model file="/models/city/building-skyscraper-a.glb" at={[10, 0, -8]} size={12} />
// "size" is the wanted height of the model in game units (the model is scaled to fit).
export default function Model({ file, at = [0, 0, 0], rot = 0, size, scale = 1, shadow = true }: {
  file: string;
  at?: [number, number, number];
  rot?: number;
  size?: number;
  scale?: number;
  shadow?: boolean;
}) {
  const gltf = useLoader(GLTFLoader, file);
  const obj = useMemo(() => {
    const o = gltf.scene.clone(true);
    o.traverse((c) => {
      const m = c as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = shadow;
        m.receiveShadow = shadow;
      }
    });
    return o;
  }, [gltf, shadow]);
  const k = useMemo(() => {
    if (!size) return scale;
    const h = new THREE.Box3().setFromObject(gltf.scene).getSize(new THREE.Vector3()).y || 1;
    return (size / h) * scale;
  }, [gltf, size, scale]);
  return <primitive object={obj} position={at} rotation-y={rot} scale={k} />;
}
