import { CELLS, SLOPE } from "./noise";
import { SKINS } from "./soft-geometry";

/**
 * What the groceries are made of. Every part names its material (`skin`), and this code gives that material its
 * grain, wear and sheen: printed board with rubbed edges, a painted can with cold drops on it, crust, shell, skin,
 * wax, pulp, brown paper, crinkled film, foil and the oak of a shelf. It is all computed from the point's place on the resting shape, so no
 * picture files are needed and nothing slides when a product bends.
 *
 * Detail is chosen for the size a product is seen at (about 90 pixels per unit): any layer finer than a pixel
 * fades out instead of shimmering, because the noise is a texture with smaller copies of itself. FINE is off on phones and when the browser draws in software.
 */
const ids = SKINS.map((name, i) => `#define ${name.toUpperCase()}_ ${i}`).join("\n");

export const SURFACE_VERTEX = /* glsl */ `
attribute vec2 made; varying vec2 vMade; varying vec3 vSoft; varying vec3 vRest;
`;

export const SURFACE_PARS = /* glsl */ `
${ids}
varying vec2 vMade; varying vec3 vSoft; varying vec3 vRest;
uniform float uDim; uniform float uGhost; uniform vec3 uGhostColor; uniform mat3 normalMatrix; uniform highp sampler3D uNoise;
#ifdef RELIEF
uniform sampler2D uRelief;
#endif
// set by surface(), read where three.js builds the material
vec3 sSlope; vec3 sCoatSlope; vec3 sTint; float sRough; float sMetal; float sCoat; float sCoatRough; float sGlow; float sRim; float sDeep;
float sPix;

float dice(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
/** One layer of noise, f cells per unit: its slope per cell (xyz) and its value (w, 0 to 1). See noise.ts. */
vec4 grain(vec3 p, float f) {
  vec4 n = textureLod(uNoise, p * f / ${CELLS}.0, max(0.0, log2(f * sPix * 6.0)));
  return vec4((n.xyz - 0.5) * ${(2 * SLOPE).toFixed(1)}, n.w);
}
vec4 layers(vec3 p, float f) {
  vec4 n = grain(p, f) + 0.5 * grain(p + 7.3, f * 2.3);
  #ifdef FINE
  n += 0.28 * grain(p + 3.1, f * 5.1);
  return n / 1.78;
  #else
  return n / 1.5;
  #endif
}
/** Round drops scattered over a sheet: their slope (xy), and how far inside one the point is (z). */
vec3 drops(vec2 q, float size, float share) {
  vec2 cell = floor(q / size), f = fract(q / size) - 0.5;
  if (dice(vec3(cell, size * 97.0)) > share) return vec3(0.0);
  float rad = mix(0.12, 0.29, pow(dice(vec3(cell.yx, size * 31.0)), 2.0));
  if (rad * size < 1.3 * sPix) return vec3(0.0);
  vec2 d = (f - (vec2(dice(vec3(cell, 3.7)), dice(vec3(cell, 7.9))) - 0.5) * 0.4) / rad;
  d.y *= 0.84;
  float t = length(d);
  return t < 1.0 ? vec3(-d * (0.55 + 0.9 * t * t), 1.0 - t * t) : vec3(0.0);
}
/** Dark or light spots in the body of a material. */
float spots(vec3 p, float size, float share, float big) {
  vec3 cell = floor(p / size), f = fract(p / size) - 0.5;
  if (dice(cell + size) > share) return 0.0;
  vec3 o = (vec3(dice(cell + 1.7), dice(cell + 4.1), dice(cell + 8.3)) - 0.5) * 0.5;
  float r = big * mix(0.5, 1.0, dice(cell + 2.9));
  return smoothstep(r, r * 0.45, length(f - o)) * (1.0 - smoothstep(0.5, 1.2, sPix / (size * r)));
}

void surface(inout vec3 c) {
  int k = int(vMade.x + 0.5);
  vec3 p = vSoft, n = normalize(vRest);
  sPix = max(length(dFdx(p)), length(dFdy(p)));
  sSlope = sCoatSlope = vec3(0.0); sTint = vec3(1.0); sRough = roughness; sMetal = 0.0; sGlow = 0.0; sRim = 0.0; sDeep = 0.0;
  sCoat = 1.0; sCoatRough = 0.24; // plastic: the material's own clear coat, moulded not quite flat
  if (k == PLASTIC_) {
    sCoatSlope = grain(p, 2.6).xyz * 0.03;
    sSlope = sCoatSlope * 0.6;
  } else if (k == CARD_) {
    // printed board: never quite flat, and the print is rubbed off its folds
    vec4 panel = grain(p, 1.7), rub = layers(p, 8.0);
    float worn = smoothstep(0.06, 0.24, vMade.y) * smoothstep(0.42, 0.66, rub.w);
    sSlope = panel.xyz * 0.035 + grain(p * vec3(1.0, 0.4, 1.0), 38.0).xyz * 0.03;
    sCoatSlope = panel.xyz * 0.03;
    c = mix(c * (0.975 + 0.05 * rub.w), vec3(0.86, 0.81, 0.72), worn * 0.75);
    sRough = mix(0.5, 0.9, worn); sCoat = 0.5 * (1.0 - worn); sCoatRough = 0.32;
  } else if (k == METAL_) {
    // spun aluminium: fine rings round the middle
    float r = length(p.xz);
    float rings = grain(vec3(r, 0.0, 0.02), 60.0).x;
    sSlope = vec3(p.x, 0.0, p.z) / max(r, 0.02) * rings * 0.1 + grain(p, 5.0).xyz * 0.02;
    sMetal = 1.0; sRough = 0.27; sCoat = 0.0; c = mix(c, vec3(0.79, 0.8, 0.82), 0.7);
  } else if (k == CAN_) {
    // ink on aluminium under varnish; whites are printed solid
    float solid = smoothstep(0.45, 0.8, min(c.r, min(c.g, c.b)));
    sMetal = 0.62 * (1.0 - solid); sRough = 0.3; sCoat = 1.0; sCoatRough = 0.05; c *= 1.0 + 0.25 * sMetal;
    sCoatSlope = grain(p, 2.2).xyz * 0.012;
    float a = atan(p.x, p.z);
    vec2 q = vec2(a * 0.64, p.y);
    vec3 d = drops(q, 0.3, 0.3);
    #ifdef FINE
    if (d.z <= 0.0) d = drops(q + 3.3, 0.15, 0.42);
    if (d.z <= 0.0) d = drops(q + 9.1, 0.08, 0.5);
    #endif
    if (d.z > 0.0) {
      vec3 slope = d.x * vec3(cos(a), 0.0, -sin(a)) + vec3(0.0, d.y, 0.0);
      sCoatSlope = slope; sSlope = slope * 0.7; sCoatRough = 0.02; sRough = 0.12;
      c *= 0.86 - 0.4 * dot(d.xy, vec2(0.35, -0.8)); // a drop turns its picture upside down: light below, dark above
    }
  } else if (k == BOTTLE_) {
    // clear plastic filled to the shoulder: the juice glows a little, the wall is thickest at the rim
    vec4 wall = grain(p * vec3(1.0, 0.6, 1.0), 2.8);
    sCoatSlope = wall.xyz * 0.045; sSlope = wall.xyz * 0.03;
    c *= mix(1.0, 0.86 + 0.28 * wall.w, 0.7); // cloudy juice
    float air = smoothstep(0.62, 0.66, p.y);
    c = mix(c, vec3(1.0, 0.86, 0.68), air * 0.62);
    sRough = 0.2; sCoat = 1.0; sCoatRough = 0.03; sGlow = 0.1; sRim = 0.8;
    #ifdef FINE
    float a = atan(p.x, p.z);
    vec3 d = drops(vec2(a * 0.66, p.y), 0.21, 0.26);
    if (d.z > 0.0) { sCoatSlope = d.x * vec3(cos(a), 0.0, -sin(a)) + vec3(0.0, d.y, 0.0); c *= 0.94 - 0.28 * dot(d.xy, vec2(0.35, -0.8)); }
    #endif
  } else if (k == CRUST_) {
    // baked: blistered and matt, darkest where the oven caught the top
    vec4 bake = layers(p, 4.2), fine = layers(p + 11.0, 17.0);
    float crumb = smoothstep(0.55, 0.75, c.b / max(c.r, 0.01) * 1.45); // the cut ends are pale
    sSlope = mix(bake.xyz * 0.42 + fine.xyz * 0.5, fine.xyz * 0.42, crumb);
    c *= mix(0.62 + 0.78 * bake.w, 0.93 + 0.14 * fine.w, crumb);
    float top = smoothstep(0.25, 0.95, n.y);
    c = mix(c, c * vec3(0.6, 0.46, 0.38), (1.0 - crumb) * top * smoothstep(0.3, 0.7, bake.w) * 0.8);
    c = mix(c, vec3(0.86, 0.66, 0.42), (1.0 - crumb) * (1.0 - top) * 0.16 * smoothstep(0.45, 0.85, fine.w)); // a dusting of flour
    sRough = 0.82; sCoat = 0.0; sGlow = 0.05 * crumb; sDeep = 0.7;
  } else if (k == SHELL_) {
    vec4 pores = grain(p, 24.0), body = layers(p, 3.0);
    sSlope = pores.xyz * 0.1 + grain(p, 9.0).xyz * 0.025 + body.xyz * 0.03;
    c *= mix(vec3(1.0), vec3(0.86, 0.72, 0.6), 0.22 * spots(p, 0.12, 0.4, 0.3) + 0.12 * smoothstep(0.4, 0.8, body.w));
    sRough = 0.58; sCoat = 0.1; sCoatRough = 0.5; sGlow = 0.04; sRim = 0.2;
  } else if (k == TUBER_) {
    // russet skin: a fine net, pale and dark specks, a little of the field still on it
    vec4 net = layers(p, 11.0), low = layers(p + 5.0, 2.1);
    float soil = smoothstep(0.5, 0.78, low.w);
    float speck = spots(p, 0.17, 0.55, 0.26);
    sSlope = net.xyz * 0.5 + low.xyz * 0.1;
    c *= 0.72 + 0.5 * net.w;
    c = mix(c, c * vec3(0.55, 0.42, 0.32), max(0.72 * speck, 0.5 * soil));
    sRough = mix(0.74, 0.95, soil); sCoat = 0.0; sDeep = 0.6;
  } else if (k == CHEESE_) {
    vec4 wax = layers(p, 3.4);
    sSlope = wax.xyz * 0.06 + grain(p * vec3(0.5, 3.0, 0.5), 7.0).xyz * 0.035; // the wire that cut it
    c *= 0.93 + 0.14 * wax.w;
    sRough = 0.46; sCoat = 0.22; sCoatRough = 0.32; sGlow = 0.06; sRim = 0.3; sDeep = 0.6;
  } else if (k == PULP_) {
    // pressed from old paper: matt, felted, with flecks of what it was
    vec4 felt = layers(p, 13.0), broad = grain(p, 2.4);
    sSlope = felt.xyz * 0.34 + grain(p, 34.0).xyz * 0.2 + broad.xyz * 0.04;
    c *= 0.86 + 0.2 * felt.w + 0.08 * broad.w;
    c = mix(c, c * vec3(0.6, 0.58, 0.56), 0.6 * spots(p, 0.1, 0.35, 0.2));
    sRough = 0.96; sCoat = 0.0; sDeep = 0.4;
  } else if (k == KRAFT_) {
    // brown paper: long fibres, and the creases of a sack that has been carried
    vec4 fold = layers(p * vec3(1.0, 0.8, 1.0) + 0.35 * grain(p, 1.6).xyz, 2.7), fibre = grain(vec3(p.x, p.y * 0.12, p.z), 30.0);
    sSlope = fold.xyz * 0.42 + fibre.xyz * 0.12;
    c *= 0.84 + 0.2 * fold.w + 0.12 * fibre.w;
    sRough = 0.86; sCoat = 0.0; sDeep = 0.4;
  } else if (k == FILM_) {
    // a thin bag: pulled into creases towards both seams
    float pull = smoothstep(0.35, 0.95, abs(p.y));
    vec4 crease = grain(vec3(p.x * 2.1, p.y * 0.5, p.z) + 0.3 * grain(p, 2.0).xyz, 4.2), tiny = layers(vec3(p.x, p.y * 0.55, p.z), 10.0);
    sCoatSlope = crease.xyz * mix(0.32, 0.6, pull) + tiny.xyz * mix(0.14, 0.3, pull);
    sSlope = sCoatSlope * 0.55;
    sRough = 0.4; sCoat = 1.0; sCoatRough = 0.07; sGlow = 0.03; sDeep = 0.35;
  } else if (k == WOOD_) {
    // painted timber: a little of the grain shows through, and the paint is thin on the edges
    vec4 vein = grain(vec3(p.x, p.y * 0.08, p.z) + 0.03 * grain(p, 1.4).xyz, 13.0), hair = grain(vec3(p.x, p.y * 0.05, p.z), 37.0);
    float worn = smoothstep(0.05, 0.2, vMade.y) * smoothstep(0.46, 0.6, layers(p * vec3(1.0, 0.45, 1.0), 6.5).w);
    sSlope = vein.xyz * 0.09 + hair.xyz * 0.05;
    sCoatSlope = vein.xyz * 0.05;
    c *= 0.95 + 0.09 * vein.w;
    c = mix(c, mix(vec3(0.7, 0.48, 0.28), vec3(0.46, 0.28, 0.15), hair.w), worn * 0.22);
    sRough = mix(0.46, 0.85, worn); sCoat = 0.4 * (1.0 - worn); sCoatRough = 0.26;
  } else if (k == OAK_) {
    // a shelf board: the grain runs along it (x). Growth rings cut lengthways, fine open pores, an oiled face
    vec3 q = p + vec3(floor(p.y * 0.37 + 0.5) * 3.7, 0.0, 0.0);
    float drift = grain(vec3(q.x * 0.16, 0.3, q.z * 0.25), 1.3).w - 0.5;
    float ring = length(vec2(q.y * 0.6 + 0.9, q.z + drift * 1.3 + 0.35)) * 11.0 + (layers(q * vec3(0.12, 1.0, 1.0), 2.6).w - 0.5) * 2.2;
    float step1 = fwidth(ring), phase = fract(ring);
    float late = mix(smoothstep(0.35, 0.92, phase) * (1.0 - smoothstep(0.93, 1.0, phase)), 0.3, smoothstep(0.25, 0.9, step1));
    vec4 pore = grain(vec3(q.x * 0.07, q.y, q.z), 46.0), hair = grain(vec3(q.x * 0.05, q.y, q.z), 21.0);
    float open = smoothstep(0.6, 0.82, pore.w);
    c = mix(vec3(0.62, 0.42, 0.24), vec3(0.36, 0.205, 0.1), clamp(0.12 + 0.5 * late + 0.34 * open + 0.4 * (hair.w - 0.5), 0.0, 1.0));
    sSlope = pore.xyz * 0.12 + hair.xyz * 0.08;
    sRough = 0.52 + 0.12 * late + 0.16 * open; sCoat = 0.22; sCoatRough = 0.42; sCoatSlope = hair.xyz * 0.05;
  } else if (k == BRASS_) {
    // polished, with the odd fingermark
    vec4 hand = layers(p * vec3(6.0, 1.0, 1.0), 2.4);
    sSlope = hand.xyz * 0.02; sMetal = 1.0; sRough = 0.16 + 0.2 * smoothstep(0.5, 0.75, hand.w); sCoat = 0.0; c = mix(c, vec3(1.0, 0.68, 0.24), 0.55);
  } else if (k == FOIL_) {
    vec4 fold = layers(p * vec3(1.0, 0.2, 1.0), 5.5);
    sSlope = fold.xyz * 0.34; sMetal = 1.0; sRough = 0.3; sCoat = 0.0; c = mix(c, vec3(0.82, 0.83, 0.86), 0.6);
  }
}
/** A height drawn on the relief sheet (holes, peas, waffle), turned into a slope of the surface on screen. */
vec3 embossed(vec3 normal, float depth) {
  #ifdef RELIEF
  vec2 dx = dFdx(vMapUv), dy = dFdy(vMapUv);
  float h = texture2D(uRelief, vMapUv).r;
  vec2 dh = vec2(texture2D(uRelief, vMapUv + dx).r, texture2D(uRelief, vMapUv + dy).r) - h;
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
  vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
  float det = dot(sx, r1);
  float unit = length(sx) / max(length(dFdx(vSoft)), 1e-5); // the sheet's heights are in the product's own units
  return normalize(abs(det) * normal - sign(det) * depth * unit * (dh.x * r1 + dh.y * r2));
  #else
  return normal;
  #endif
}
vec3 sloped(vec3 normal, vec3 slope) { vec3 n = normalize(vRest); return normalize(normal - normalMatrix * (slope - dot(slope, n) * n)); }
`;

/** Goes where three.js has just read the label: the ghost's hatching, then the material, then "not selected". */
export const SURFACE_COLOR = /* glsl */ `
surface(diffuseColor.rgb);
#ifdef RELIEF
if (sDeep > 0.0) diffuseColor.rgb *= mix(1.0, smoothstep(0.0, 0.5, texture2D(uRelief, vMapUv).r), sDeep * 0.75); // hollows keep the light out
#endif
if (uGhost > 0.001) {
  float stripe = fract((vSoft.x + vSoft.y + vSoft.z) * 3.4);
  if (stripe > 1.0 - 0.52 * uGhost) discard;
  diffuseColor.rgb = mix(diffuseColor.rgb, uGhostColor, uGhost);
  sMetal *= 1.0 - uGhost; sGlow *= 1.0 - uGhost;
}
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)) * 0.55 + 0.38), uDim * 0.92);
sMetal *= 1.0 - uDim; sGlow *= 1.0 - uDim;
`;
