import { BoxGeometry, CanvasTexture, Color, DynamicDrawUsage, InstancedMesh, Matrix4, MeshBasicMaterial, MeshDepthMaterial, PlaneGeometry, Quaternion, ShadowMaterial, Vector3, Vector4 } from "three";
import type { Body, Box } from "./world";

/**
 * What ties the live groceries to the picture of the shop behind them. The boards and counters of that picture are
 * here once more as boxes nobody sees: they hide what is behind them, and show the shadows that fall on them. A soft
 * dark patch under everything that stands or lands is the last bit of contact a shadow map cannot give.
 */
const MOST = 8;
/** From the upper left, a little in front: where the big soft lamp stood when the pictures were taken. */
export const LAMP = new Vector3(-0.455, 0.6, 0.66).normalize();
const [m, at, size, turn, up, q] = [new Matrix4(), new Vector3(), new Vector3(), new Quaternion(), new Vector3(), new Quaternion()];
const none = new Quaternion();
const shade = new Color();

export class Floor {
  readonly boards: InstancedMesh<BoxGeometry, ShadowMaterial>;
  readonly patches: InstancedMesh<PlaneGeometry, MeshBasicMaterial>;
  /** the picture's own frame on the screen, in drawing-buffer pixels: middle and half size, and how round its corners are */
  readonly frame = { value: new Vector4() };
  readonly round = { value: 0 };
  /** how strongly a shadow shows on each board */ private readonly shades = { value: new Array<number>(MOST).fill(1) };

  constructor() {
    // not blended: it is drawn first, on an empty canvas, and so it can also hide what stands behind a board
    const material = new ShadowMaterial({ color: "#000000", opacity: 0.46, transparent: false });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { uFrame: this.frame, uRound: this.round, uLamp: { value: LAMP }, uShade: this.shades });
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>\nuniform vec3 uLamp; uniform float uShade[${MOST}]; varying float vLit;`)
        .replace("#include <defaultnormal_vertex>", "#include <defaultnormal_vertex>\nvLit = smoothstep(0.0, 0.12, dot(normalize(transformedNormal), uLamp)) * uShade[gl_InstanceID];");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform vec4 uFrame; uniform float uRound; varying float vLit;")
        .replace("#include <logdepthbuf_fragment>", "#include <logdepthbuf_fragment>\nvec2 past = abs(gl_FragCoord.xy - uFrame.xy) - uFrame.zw + uRound;\nif (length(max(past, 0.0)) > uRound) discard;")
        // the sides that face away from the lamp are dark in the picture already
        .replace(/}\s*$/, "gl_FragColor.a *= vLit;\n}");
    };
    this.boards = new InstancedMesh(new BoxGeometry(1, 1, 1), material, MOST);
    this.boards.receiveShadow = true;
    // three.js lets whatever takes these soft shadows throw one too, but each board's own shadow is in the picture already
    this.boards.customDepthMaterial = new MeshDepthMaterial({ colorWrite: false, depthWrite: false });
    this.boards.renderOrder = -1;

    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const c = canvas.getContext("2d")!;
    // a foot of any shape, a little rounded, and how the light fades in towards it
    c.shadowColor = "#000";
    c.shadowBlur = 11;
    c.shadowOffsetX = 200;
    c.beginPath();
    c.roundRect(14 - 200, 14, 36, 36, 9);
    c.fill();
    const soft = new MeshBasicMaterial({ map: new CanvasTexture(canvas), transparent: true, depthWrite: false, toneMapped: false });
    // each patch's own strength travels in its colour
    soft.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace("#include <color_fragment>", "diffuseColor = vec4(vec3(0.02, 0.03, 0.1), diffuseColor.a * vColor.r);");
    };
    this.patches = new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), soft, 24);
    this.patches.instanceMatrix.setUsage(DynamicDrawUsage);
    for (let i = 0; i < 24; i++) this.patches.setColorAt(i, shade.setScalar(0));
    this.boards.frustumCulled = this.patches.frustumCulled = false;
  }

  lay(boxes: readonly Box[]) {
    const seen = boxes.filter((b) => !b.bare).slice(0, MOST);
    seen.forEach((b, i) => {
      this.boards.setMatrixAt(i, m.compose(at.set(b.x, b.y, b.z), none, size.set(b.w, b.h, b.d)));
      this.shades.value[i] = b.shade ?? 1;
    });
    this.boards.count = seen.length;
    this.boards.visible = seen.length > 0;
    this.boards.instanceMatrix.needsUpdate = true;
  }

  /** Under every product: how high it is over whatever is below, and so how dark the patch. `bars` get one too. */
  touch(bodies: readonly Body[], boxes: readonly Box[], bars: readonly Box[], foot: number) {
    let n = 0;
    const put = (x: number, y: number, z: number, w: number, d: number, angle: number, strength: number) => {
      this.patches.setMatrixAt(n, m.compose(at.set(x, y + 0.006, z), turn.setFromAxisAngle(up.set(0, 1, 0), angle), size.set(w, 1, d)));
      this.patches.setColorAt(n++, shade.setScalar(strength));
    };
    for (const b of bodies) {
      if (b.scale < 0.05 || b.ghost > 0.5) continue;
      const { w, h, d } = b.solid;
      q.copy(b.q);
      // how far it reaches down, as it lies now
      const [rx, ry, rz] = [2 * (q.x * q.y + q.w * q.z), 1 - 2 * (q.x * q.x + q.z * q.z), 2 * (q.y * q.z - q.w * q.x)].map(Math.abs) as [number, number, number];
      const low = b.p.y - ((rx * w + ry * h + rz * d) / 2) * b.scale;
      let top = -Infinity;
      for (const list of [boxes, bars]) {
        for (const s of list) {
          const t = s.y + s.h / 2;
          if (!s.bare && t < low + 0.3 && t > top && Math.abs(b.p.x - s.x) < s.w / 2 && Math.abs(b.p.z - s.z) < s.d / 2) top = t;
        }
      }
      if (top === -Infinity) continue;
      const gap = Math.max(0, low - top) / b.scale;
      const wide = 1.62 + gap * 0.9; // of the 64 pixels of the patch, the foot itself takes 36
      put(b.p.x, top, b.p.z, (ry * w + (rx + rz) * h) * b.scale * wide, (ry * d + (rx + rz) * h) * b.scale * wide, Math.atan2(2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.x * q.x + q.y * q.y)), 0.72 * Math.exp(-gap * 3.4));
    }
    for (const s of bars) if (n < 24) put(s.x, foot, s.z, s.w * 1.74, s.d * 1.74, 0, 0.72);
    this.patches.count = n;
    this.patches.visible = n > 0;
    this.patches.instanceMatrix.needsUpdate = true;
    this.patches.instanceColor!.needsUpdate = true;
  }

  dispose() {
    this.boards.geometry.dispose();
    this.boards.material.dispose();
    this.boards.customDepthMaterial?.dispose();
    this.boards.dispose();
    this.patches.geometry.dispose();
    this.patches.material.map?.dispose();
    this.patches.material.dispose();
    this.patches.dispose();
  }
}
