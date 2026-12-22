import {
  Color, DoubleSide, MeshDepthMaterial, MeshPhysicalMaterial, MeshStandardMaterial, RGBADepthPacking, Vector3, Vector4, type Material, type Side, type Texture,
} from "three";
import { noiseTexture } from "./noise";
import { SURFACE_COLOR, SURFACE_PARS, SURFACE_VERTEX } from "./surfaces";

/**
 * The softness. A mesh keeps its rest shape; the vertex shader leans, squashes and dents it by a handful of
 * numbers that the springs in world.ts change every frame. Normals are taken from the bent surface, so
 * highlights slide over a wobbling carton the way they would over a real soft one.
 */
export type JellyUniforms = {
  /** sideways lean of the ends, in object units; y is unused */ uBend: { value: Vector3 };
  /** -0.4 flat to 0.4 tall */ uSquash: { value: number };
  /** bottom of the shape and its height, in object units */ uFoot: { value: number };
  uTall: { value: number };
  /** 1 = the foot stays put (a bar on the floor), 0 = the middle does */ uRooted: { value: number };
  /** extra height (or less): a bar growing to its value without stretching its round edges */ uStretch: { value: number };
  /** a finger: where it presses (object space) and how deep */ uPoke: { value: Vector4 };
  /** 0 = full colour, 1 = grey: not selected */ uDim: { value: number };
  /** 0 = solid, 1 = hatched see-through plum: simulated, never real */ uGhost: { value: number };
  uGhostColor: { value: Color };
};

const PARS = /* glsl */ `
uniform vec3 uBend; uniform float uSquash; uniform float uFoot; uniform float uTall; uniform float uRooted; uniform float uStretch; uniform vec4 uPoke;
vec3 jelly(vec3 p, float lift) {
  p.y += lift;
  float t = clamp((p.y - uFoot) / uTall, 0.0, 1.0);
  float c = 2.0 * t - 1.0;
  p.xz += uBend.xz * mix(c * abs(c), 1.6 * t * t, uRooted);
  float s = 1.0 + uSquash;
  float belly = 1.0 + (inversesqrt(s) - 1.0) * (1.45 - 0.9 * c * c);
  p.xz *= belly;
  float mid = uFoot + uTall * mix(0.5, 0.0, uRooted);
  p.y = mid + (p.y - mid) * s;
  vec3 d = p - uPoke.xyz;
  p -= normalize(uPoke.xyz + vec3(1e-4)) * uPoke.w * exp(-dot(d, d) * 5.0);
  return p;
}
vec3 jellyNormal(vec3 p, vec3 n, float lift) {
  vec3 a = normalize(abs(n.y) < 0.9 ? cross(n, vec3(0.0, 1.0, 0.0)) : cross(n, vec3(1.0, 0.0, 0.0)));
  vec3 b = cross(n, a);
  vec3 o = jelly(p, lift);
  return normalize(cross(jelly(p + a * 0.01, lift) - o, jelly(p + b * 0.01, lift) - o));
}
`;
/** Between its rounded edges (0.44 of a unit block) a bar stretches evenly; the edges themselves only move. */
const LIFT = "float lift = clamp((position.y + 0.44) / 0.88, 0.0, 1.0) * uStretch;";

export function jellyUniforms(foot: number, tall: number, rooted = false): JellyUniforms {
  return {
    uBend: { value: new Vector3() }, uSquash: { value: 0 }, uFoot: { value: foot }, uTall: { value: tall }, uRooted: { value: rooted ? 1 : 0 }, uStretch: { value: 0 },
    uPoke: { value: new Vector4(0, 1, 0, 0) }, uDim: { value: 0 }, uGhost: { value: 0 }, uGhostColor: { value: new Color("#98298a") },
  };
}

type Look = { map?: Texture; /** heights that go with the map: 0.5 is flat */ relief?: Texture; color?: string; roughness?: number; clearcoat?: number; side?: Side; /** phones: no clear coat, less grain */ simple?: boolean };

export function jellyMaterial(uniforms: JellyUniforms, { map, relief, color = "#ffffff", roughness = 0.42, clearcoat = 0.55, side, simple }: Look) {
  const base = { map: map ?? null, color: new Color(color), roughness, metalness: 0, ...(side === undefined ? {} : { side }) };
  const m = simple ? new MeshStandardMaterial(base) : new MeshPhysicalMaterial({ ...base, clearcoat, clearcoatRoughness: 0.22 });
  m.defines = { ...m.defines, ...(simple ? {} : { FINE: "" }), ...(relief ? { RELIEF: "" } : {}) };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, { uNoise: { value: noiseTexture() } }, relief ? { uRelief: { value: relief } } : {});
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${SURFACE_VERTEX}${PARS}`)
      .replace("#include <beginnormal_vertex>", `${LIFT}\nvec3 objectNormal = jellyNormal(position, normal, lift);`)
      .replace("#include <begin_vertex>", "vec3 transformed = jelly(position, lift);\nvMade = made; vSoft = position; vRest = normal;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <clipping_planes_pars_fragment>", `#include <clipping_planes_pars_fragment>\n${SURFACE_PARS}`) // after the label's coordinates
      .replace("#include <map_fragment>", `#include <map_fragment>\n${SURFACE_COLOR}`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = sRough;")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = sMetal;")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = sloped(embossed(normal, 0.07), sSlope);")
      .replace("#include <clearcoat_normal_fragment_maps>", "#include <clearcoat_normal_fragment_maps>\n#ifdef USE_CLEARCOAT\nclearcoatNormal = sloped(clearcoatNormal, sCoatSlope);\n#endif")
      .replace("#include <lights_physical_fragment>", `#include <lights_physical_fragment>
        #ifdef USE_CLEARCOAT
        material.clearcoat = int(vMade.x + 0.5) == PLASTIC_ ? clearcoat : sCoat;
        material.clearcoatRoughness = max(sCoatRough, 0.0525);
        #endif
        // light that enters and comes out again beside where it went in: most where the edge is thin
        float away = 1.0 - saturate(dot(normal, normalize(vViewPosition)));
        totalEmissiveRadiance += diffuseColor.rgb * sGlow * (0.6 + 0.9 * away * away);
        material.diffuseColor *= 1.0 - sRim * 0.55 * smoothstep(0.55, 1.0, away);`);
  };
  // every product shares one compiled program: only the numbers differ
  m.customProgramCacheKey = () => "jelly-2";
  return m;
}

/** The same softness for the shadow, so a leaning carton casts a leaning shadow. */
export function jellyShadow(uniforms: JellyUniforms): Material {
  const m = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: DoubleSide });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${PARS}`)
      .replace("#include <begin_vertex>", `${LIFT}\nvec3 transformed = jelly(position, lift);`);
  };
  m.customProgramCacheKey = () => "jelly-shadow";
  return m;
}
