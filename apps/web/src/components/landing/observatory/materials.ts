"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { SCENE_COLORS } from "@/lib/motion";

/**
 * Glass without transmission (which would draw the whole scene twice): nearly clear face-on and
 * brighter towards its edges, as real glass reads against a light ground.
 */
function glassMaterial() {
  const m = new THREE.MeshPhysicalMaterial({ color: "#b9d7e8", roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.04, transparent: true, opacity: 0.3, depthWrite: false });
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      "float rim = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2);\n  diffuseColor.a = clamp(diffuseColor.a + rim * 0.75, 0.0, 1.0);\n  #include <opaque_fragment>",
    );
  };
  return m;
}

/** Materials from docs/frontend/experience-upgrade/ART_DIRECTION_V2.md. Created once, disposed on unmount. */
export function useObservatoryMaterials() {
  const mats = useMemo(() => {
    const ceramic = (color: string, roughness: number, clearcoat: number) =>
      new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat, clearcoatRoughness: 0.35 });
    const anodised = (color: string) => new THREE.MeshStandardMaterial({ color, metalness: 0.15, roughness: 0.36 });
    return {
      ceramic: ceramic(SCENE_COLORS.ceramic, 0.5, 0.5),
      stone: ceramic(SCENE_COLORS.stone, 0.68, 0.2),
      sand: ceramic(SCENE_COLORS.sand, 0.55, 0.35),
      clay: ceramic(SCENE_COLORS.clay, 0.6, 0.25),
      metal: new THREE.MeshStandardMaterial({ color: SCENE_COLORS.ink, metalness: 0.7, roughness: 0.3 }),
      gold: new THREE.MeshStandardMaterial({ color: SCENE_COLORS.gold, metalness: 0.55, roughness: 0.32, transparent: true }),
      a: anodised(SCENE_COLORS.targetA),
      b: anodised(SCENE_COLORS.targetB),
      glass: glassMaterial(),
      sheet: new THREE.MeshStandardMaterial({ color: "#d9a84a", metalness: 0.35, roughness: 0.3, transparent: true, opacity: 0.2, depthWrite: false }),
      path: new THREE.MeshStandardMaterial({ color: SCENE_COLORS.ink, roughness: 0.5, metalness: 0.2, transparent: true, opacity: 0.4 }),
      tinted: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.28, metalness: 0.2 }),
    };
  }, []);
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  return mats;
}

export type ObservatoryMaterials = ReturnType<typeof useObservatoryMaterials>;

/** Light panels around the object: [position, size, brightness]. Long strips give the metal clean highlights. */
const PANELS: readonly [THREE.Vector3Tuple, THREE.Vector3Tuple, number][] = [
  [[0, 7, 1], [7, 0.1, 5], 7],
  [[-7, 2.5, 2], [0.1, 6, 1.4], 11],
  [[7, 2.5, 3], [0.1, 6, 2.4], 8],
  [[0, 2.5, 8], [5, 2.2, 0.1], 2.5],
  [[2, 3, -8], [6, 3.5, 0.1], 4],
];

/** A small photographic studio, generated in code and baked into the reflections (no downloaded HDRI). */
export function StudioLight() {
  const get = useThree((s) => s.get);
  useEffect(() => {
    const { gl, scene } = get();
    const studio = new THREE.Scene();
    studio.background = new THREE.Color("#b9b6ae");
    const box = new THREE.BoxGeometry(1, 1, 1);
    const lights = PANELS.map(([position, size, power]) => {
      const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power * 0.985, power * 0.95) });
      const mesh = new THREE.Mesh(box, mat);
      mesh.position.set(...position);
      mesh.scale.set(...size);
      studio.add(mesh);
      return mat;
    });
    const pmrem = new THREE.PMREMGenerator(gl);
    const target = pmrem.fromScene(studio, 0.03);
    pmrem.dispose();
    box.dispose();
    lights.forEach((m) => m.dispose());
    scene.environment = target.texture;
    scene.environmentIntensity = 0.78;
    return () => {
      scene.environment = null;
      target.dispose();
    };
  }, [get]);
  return null;
}
