"use client";

import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

// A human model from public/models, standing or walking
function Model({ moving, look }: { moving: RefObject<boolean>; look: string }) {
  const file = useLoader(GLTFLoader, `/models/${look}.glb`);
  const model = useMemo(() => clone(file.scene), [file]);
  const mixer = useMemo(() => new THREE.AnimationMixer(model), [model]);
  const actions = useRef<THREE.AnimationAction[]>([]);

  useEffect(() => {
    actions.current = ["Idle", "Walk"].map((name) =>
      mixer.clipAction(THREE.AnimationClip.findByName(file.animations, name)!),
    );
    actions.current.forEach((a) => a.play());
    return () => {
      mixer.stopAllAction();
    };
  }, [file, mixer]);

  useFrame((_, delta) => {
    const [stand, step] = actions.current;
    if (!step) return;
    // Blend smoothly between standing and walking
    const weight = THREE.MathUtils.damp(step.getEffectiveWeight(), moving.current ? 1 : 0, 10, delta);
    step.setEffectiveWeight(weight);
    stand.setEffectiveWeight(1 - weight);
    step.timeScale = 1.5;
    mixer.update(delta);
  });

  return <primitive object={model} scale={1.35} />;
}

// If the model files are missing, show the simple figure instead of crashing
class Safe extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export const looks = [
  { id: "person", label: "Casual (man)" },
  { id: "aina", label: "Tudung (woman)" },
  { id: "zara", label: "Streetwear (woman)" },
  { id: "ravi", label: "Sporty (man)" },
  { id: "dan", label: "Hoodie (man)" },
];

export default function Person({ moving, fallback, look }: { moving: RefObject<boolean>; fallback: ReactNode; look: string }) {
  return (
    <Safe key={look} fallback={fallback}>
      <Suspense fallback={fallback}>
        <Model moving={moving} look={look} />
      </Suspense>
    </Safe>
  );
}
