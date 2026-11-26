"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { SCENE_COLORS } from "@/lib/motion";

/** Materials from docs/frontend/visual-upgrade/ART_DIRECTION.md. Created once, disposed on unmount. */
export function useObservatoryMaterials() {
  const mats = useMemo(() => {
    const ceramic = (color: string, roughness: number, clearcoat: number) =>
      new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat, clearcoatRoughness: 0.5 });
    const glow = (color: string) => new THREE.MeshStandardMaterial({ color, metalness: 0.2, roughness: 0.38 });
    return {
      ceramic: ceramic(SCENE_COLORS.ceramic, 0.6, 0.35),
      stone: ceramic(SCENE_COLORS.stone, 0.72, 0.15),
      sand: ceramic(SCENE_COLORS.sand, 0.66, 0.25),
      clay: ceramic(SCENE_COLORS.clay, 0.7, 0.15),
      metal: new THREE.MeshStandardMaterial({ color: SCENE_COLORS.ink, metalness: 0.75, roughness: 0.36 }),
      gold: new THREE.MeshStandardMaterial({ color: SCENE_COLORS.gold, metalness: 1, roughness: 0.3 }),
      a: glow(SCENE_COLORS.targetA),
      b: glow(SCENE_COLORS.targetB),
      glass: new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.06, clearcoat: 1, transparent: true, opacity: 0.22, depthWrite: false }),
      sheet: new THREE.MeshStandardMaterial({
        color: SCENE_COLORS.gold,
        metalness: 0.5,
        roughness: 0.4,
        transparent: true,
        opacity: 0.05,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      path: new THREE.MeshStandardMaterial({ color: SCENE_COLORS.ink, roughness: 0.5, metalness: 0.2, transparent: true, opacity: 0.2 }),
      history: new THREE.MeshStandardMaterial({ color: SCENE_COLORS.ink, roughness: 0.4, transparent: true, opacity: 0 }),
      tinted: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.32, metalness: 0.18 }),
    };
  }, []);
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  return mats;
}

export type ObservatoryMaterials = ReturnType<typeof useObservatoryMaterials>;

/** Soft studio reflections from three's built-in RoomEnvironment (no downloaded HDRI). */
export function RoomLight() {
  const get = useThree((s) => s.get);
  useEffect(() => {
    const { gl, scene } = get();
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const target = pmrem.fromScene(room, 0.04);
    room.dispose();
    pmrem.dispose();
    scene.environment = target.texture;
    scene.environmentIntensity = 0.6;
    return () => {
      scene.environment = null;
      target.dispose();
    };
  }, [get]);
  return null;
}
