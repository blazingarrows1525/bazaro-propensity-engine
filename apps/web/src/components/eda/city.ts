import {
  Color, DirectionalLight, DynamicDrawUsage, Group, HemisphereLight, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshDepthMaterial, MeshStandardMaterial, NeutralToneMapping,
  PCFShadowMap, PerspectiveCamera, Raycaster, RGBADepthPacking, Scene, Vector2, Vector3, WebGLRenderer, type Texture,
} from "three";
import { ramp } from "@/components/charts/scale";
import { softBox } from "@/components/stage/soft-geometry";
import { studioLight } from "@/components/stage/studio";
import { clear } from "./clear";

/** Does the light's sums ahead of time, a little at a time, so the page keeps answering meanwhile. */
export { bakeStudio as prepare } from "@/components/stage/studio";

/**
 * The week as a little city: seven streets of twenty-four towers, one per hour, as tall as their value. Drag
 * turns it, a pointer or tap reads a tower, and a tap sends a ripple through the blocks around it. It shows the
 * same grid as the flat view and the table, never anything more.
 */
export type Cell = { row: number; col: number };
type Events = { hover: (cell: Cell | null, at: { x: number; y: number }) => void; lost: () => void };

const [ROWS, COLS] = [7, 24];
const [GAP_X, GAP_Z] = [0.46, 0.66];
const TALL = 3.1;
const FLAT = 0.13; // the thinnest a block can be: its two rounded edges
const LIFT = "transformed.y += clamp((position.y + 0.44) / 0.88, 0.0, 1.0) * (tall - 1.0);";
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export class City {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(26, 1, 0.1, 100);
  private readonly city = new Group();
  private readonly blocks: InstancedMesh;
  private readonly tall: InstancedBufferAttribute;
  private readonly light: Texture;
  private readonly cells = Array.from({ length: ROWS * COLS }, () => ({ value: 0, v: 0, target: 0, wave: 0, waveV: 0, share: 0, empty: false }));
  private readonly stop = new AbortController();
  private readonly observer: ResizeObserver;
  private readonly ray = new Raycaster();
  private readonly color = new Color();
  private readonly mark = new Color("#ffb61e");
  private readonly labels: { el: HTMLElement; at: Vector3; w: number; h: number }[] = [];
  private size = { w: 1, h: 1 };
  private yaw = { value: -0.62, v: 0, target: -0.62 };
  private pitch = { value: 0.62, v: 0, target: 0.62 };
  private hovered = -1;
  private focus: { row: number | null; col: number | null } = { row: null, col: null };
  private drag: { id: number; x: number; y: number; far: number } | null = null;
  private raf = 0;
  private last = 0;
  private dead = false;
  private compiled = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly overlay: HTMLElement,
    names: readonly string[],
    private readonly events: Events,
    private readonly still: boolean,
  ) {
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
    const { renderer, scene, city } = this;
    renderer.toneMapping = NeutralToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    this.light = studioLight();
    scene.environment = this.light;
    scene.environmentIntensity = 0.7;
    const sun = new DirectionalLight("#fff4e4", 2.3);
    sun.position.set(-5, 9, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(1024);
    sun.shadow.radius = 4;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 1, far: 24 });
    scene.add(sun, new HemisphereLight("#ffffff", "#b9ccff", 0.6), city);

    const none = [0, 0, 0, 0] as const;
    const floor = new Mesh(
      softBox([COLS * GAP_X + 0.7, 0.36, ROWS * GAP_Z + 0.6], 0.16, { front: none }, { middle: [2, 2, 2] }),
      new MeshStandardMaterial({ color: "#ffffff", roughness: 0.6 }),
    );
    floor.position.y = -0.18;
    floor.receiveShadow = true;
    city.add(floor);

    const block = softBox([0.37, 1, 0.5], 0.06, { front: none }, { middle: [1, 1, 1] });
    this.tall = new InstancedBufferAttribute(new Float32Array(ROWS * COLS).fill(FLAT), 1).setUsage(DynamicDrawUsage);
    block.setAttribute("tall", this.tall);
    const paint = new MeshStandardMaterial({ roughness: 0.42 });
    const shade = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
    for (const m of [paint, shade]) {
      m.onBeforeCompile = (s) => {
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float tall;").replace("#include <begin_vertex>", `#include <begin_vertex>\n${LIFT}`);
      };
    }
    this.blocks = new InstancedMesh(block, paint, ROWS * COLS);
    this.blocks.castShadow = this.blocks.receiveShadow = true;
    this.blocks.customDepthMaterial = shade;
    this.blocks.frustumCulled = false;
    const m = new Matrix4();
    for (let i = 0; i < ROWS * COLS; i++) {
      this.blocks.setMatrixAt(i, m.makeTranslation(this.x(i % COLS), 0.5, this.z(Math.floor(i / COLS))));
      this.blocks.setColorAt(i, this.color.set("#e8f0fe"));
    }
    city.add(this.blocks);

    const word = (text: string, at: Vector3) => {
      const el = document.createElement("span");
      el.textContent = text;
      el.className = "absolute left-0 top-0 text-[0.8125rem] font-semibold";
      overlay.append(el);
      this.labels.push({ el, at, w: el.offsetWidth, h: el.offsetHeight * 0.75 }); // the letters, without the space between lines
    };
    for (const [h, text] of [[0, "midnight"], [6, "6 am"], [12, "noon"], [18, "6 pm"], [23, "11 pm"]] as const) word(text, new Vector3(this.x(h), 0, (ROWS * GAP_Z) / 2 + 0.62));
    names.forEach((name, r) => word(name, new Vector3(-(COLS * GAP_X) / 2 - 0.75, 0, this.z(r)))); // after the hours: in a small window some days give way

    const { signal } = this.stop;
    canvas.addEventListener("pointerdown", (e) => this.down(e), { signal });
    canvas.addEventListener("pointermove", (e) => this.move(e), { signal });
    canvas.addEventListener("pointerup", (e) => this.up(e), { signal });
    canvas.addEventListener("pointercancel", () => (this.drag = null), { signal });
    canvas.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && this.read(-1), { signal });
    document.addEventListener("pointerdown", (e) => e.target !== canvas && this.read(-1), { signal, capture: true });
    window.addEventListener("scroll", () => this.read(-1), { signal, passive: true });
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.dispose();
      events.lost();
    }, { signal });
    this.observer = new ResizeObserver(() => this.fit());
    this.observer.observe(canvas);
    this.fit();
    // compile before the first frame, so the page never stalls on it
    void renderer.compileAsync(scene, this.camera).then(() => {
      this.compiled = true;
      this.wake();
    });
  }

  private x = (col: number) => (col - (COLS - 1) / 2) * GAP_X;
  private z = (row: number) => (row - (ROWS - 1) / 2) * GAP_Z;

  /** New heights. The towers spring to them in a wave that runs through the day. */
  setData(values: readonly (readonly (number | null)[])[]) {
    const most = Math.max(...values.flat().map((v) => v ?? 0)) || 1;
    this.cells.forEach((c, i) => {
      const v = values[Math.floor(i / COLS)]![i % COLS]!;
      c.empty = v === null;
      c.share = (v ?? 0) / most;
      c.target = Math.max(FLAT, c.share * TALL);
      if (this.still) c.value = c.target;
      else c.v += 3.2 * Math.sin((i % COLS) * 0.55);
    });
    this.wake();
  }
  setFocus(row: number | null, col: number | null) {
    this.focus = { row, col };
    this.wake();
  }
  /** For the turn buttons: a quarter of the way round, one side or the other. */
  turn(by: number) {
    this.yaw.target = clamp(this.yaw.target + by, -1.35, 1.35);
    if (this.still) this.yaw.value = this.yaw.target;
    this.wake();
  }

  dispose() {
    if (this.dead) return;
    this.dead = true;
    cancelAnimationFrame(this.raf);
    this.stop.abort();
    this.observer.disconnect();
    this.labels.forEach((l) => l.el.remove());
    this.scene.traverse((o) => {
      if (o instanceof Mesh) {
        o.geometry.dispose();
        (o.material as MeshStandardMaterial).dispose();
      }
    });
    this.blocks.dispose();
    this.light.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss(); // give the drawing context back now, not whenever memory is next cleaned
  }

  private fit() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h || this.dead) return;
    this.size = { w, h };
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.wake();
  }

  private wake() {
    if (!this.raf && !this.dead && this.compiled) this.raf = requestAnimationFrame(this.frame);
  }
  private frame = (now: number) => {
    this.raf = 0;
    if (this.dead) return;
    const dt = Math.min(0.032, (now - this.last) / 1000 || 0.016);
    this.last = now;
    let busy = this.spin(this.yaw, dt) || this.spin(this.pitch, dt);
    busy = this.grow(dt) || busy;

    this.aim();
    const p = new Vector3();
    const spots = this.labels.map(({ at, w, h }) => {
      p.copy(at).project(this.camera);
      return { x: (p.x * 0.5 + 0.5) * this.size.w, y: (0.5 - p.y * 0.5) * this.size.h, w, h };
    });
    const free = clear(spots);
    this.labels.forEach(({ el }, i) => {
      el.style.transform = `translate3d(${spots[i]!.x.toFixed(1)}px, ${spots[i]!.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
      el.style.visibility = free[i] ? "visible" : "hidden";
    });
    this.renderer.render(this.scene, this.camera);
    if (busy) this.wake();
  };
  /** Stand where the whole city, its labels included, just fits the window from this side. */
  private aim() {
    const { camera } = this;
    const [yaw, pitch] = [this.yaw.value, this.pitch.value];
    const from = new Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const [half, deep] = [(COLS * GAP_X) / 2, (ROWS * GAP_Z) / 2];
    const p = new Vector3();
    let reach = 18;
    let rise = 0.9;
    for (let i = 0; i < 4; i++) {
      camera.position.copy(from).multiplyScalar(reach);
      camera.position.y += rise;
      camera.lookAt(0, rise, 0);
      camera.updateMatrixWorld();
      let [wide, low, high] = [0, 9, -9];
      for (const x of [-half - 1.3, half + 0.5]) {
        for (const [y, z] of [[0, -deep - 0.4], [0, deep + 1.1], [TALL * 0.55, -deep], [TALL * 0.55, deep]] as const) {
          p.set(x, y, z).project(camera);
          wide = Math.max(wide, Math.abs(p.x));
          low = Math.min(low, p.y);
          high = Math.max(high, p.y);
        }
      }
      reach *= Math.max(wide / 0.97, (high - low) / 1.84);
      rise += ((high + low) / 2) * Math.tan((camera.fov * Math.PI) / 360) * reach * 0.9;
    }
  }
  private spin(s: { value: number; v: number; target: number }, dt: number) {
    s.v += (70 * (s.target - s.value) - 11 * s.v) * dt;
    s.value += s.v * dt;
    return Math.abs(s.v) + Math.abs(s.target - s.value) > 0.002;
  }
  private grow(dt: number) {
    let busy = false;
    const n = 2;
    const h = dt / n;
    for (let k = 0; k < n; k++) {
      this.cells.forEach((c, i) => {
        c.v += (120 * (c.target - c.value) - 6.2 * c.v) * h;
        // a tap travels: each block is tugged by its neighbours
        const col = i % COLS;
        const near = (j: number, ok: boolean) => (ok ? this.cells[j]!.wave - c.wave : 0);
        const pull = near(i - 1, col > 0) + near(i + 1, col < COLS - 1) + near(i - COLS, i >= COLS) + near(i + COLS, i < COLS * (ROWS - 1));
        c.waveV += (260 * pull - 46 * c.wave - 3.4 * c.waveV) * h;
      });
      for (const c of this.cells) {
        c.value += c.v * h;
        c.wave += c.waveV * h;
      }
    }
    this.cells.forEach((c, i) => {
      if (Math.abs(c.v) + Math.abs(c.target - c.value) + Math.abs(c.wave) + Math.abs(c.waveV) * 0.2 > 0.004) busy = true;
      this.tall.setX(i, Math.max(FLAT, c.value + c.wave));
      const [row, col] = [Math.floor(i / COLS), i % COLS];
      const out = (this.focus.row !== null && this.focus.row !== row) || (this.focus.col !== null && this.focus.col !== col);
      if (i === this.hovered) this.color.copy(this.mark);
      else if (c.empty || out) this.color.set("#e3e8f4");
      else this.color.set(ramp(c.share).replace(/ /g, ",").replace("rgb(,", "rgb("));
      this.blocks.setColorAt(i, this.color);
    });
    this.tall.needsUpdate = true;
    this.blocks.instanceColor!.needsUpdate = true;
    return busy;
  }

  // ------------------------------------------------------------------ hands
  /** The tower under the pointer: a ray against each block's real height. */
  private under(e: PointerEvent) {
    const r = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), this.camera);
    const { origin: o, direction: d } = this.ray.ray;
    let [best, nearest] = [-1, Infinity];
    this.cells.forEach((c, i) => {
      const [cx, cz] = [this.x(i % COLS), this.z(Math.floor(i / COLS))];
      const lo = [cx - 0.2, 0, cz - 0.27];
      const hi = [cx + 0.2, Math.max(0.2, c.value), cz + 0.27];
      let [near, far] = [0, Infinity];
      (["x", "y", "z"] as const).forEach((axis, k) => {
        const [a, b] = [(lo[k]! - o[axis]) / d[axis], (hi[k]! - o[axis]) / d[axis]];
        near = Math.max(near, Math.min(a, b));
        far = Math.min(far, Math.max(a, b));
      });
      if (near <= far && near < nearest) [best, nearest] = [i, near];
    });
    return best;
  }
  private read(i: number) {
    if (i === this.hovered) return;
    this.hovered = i;
    if (i < 0) this.events.hover(null, { x: 0, y: 0 });
    else {
      const p = new Vector3(this.x(i % COLS), this.cells[i]!.target, this.z(Math.floor(i / COLS))).project(this.camera);
      this.events.hover({ row: Math.floor(i / COLS), col: i % COLS }, { x: (p.x * 0.5 + 0.5) * this.size.w, y: (0.5 - p.y * 0.5) * this.size.h });
    }
    this.wake();
  }
  private down(e: PointerEvent) {
    this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 };
    this.canvas.setPointerCapture(e.pointerId);
  }
  private move(e: PointerEvent) {
    const d = this.drag;
    if (!d) {
      if (e.pointerType === "mouse") this.read(this.under(e));
      return;
    }
    const [dx, dy] = [e.clientX - d.x, e.clientY - d.y];
    Object.assign(d, { x: e.clientX, y: e.clientY, far: d.far + Math.hypot(dx, dy) });
    this.yaw.target = clamp(this.yaw.target - dx * 0.0075, -1.35, 1.35);
    this.pitch.target = clamp(this.pitch.target + dy * 0.005, 0.24, 1.25);
    if (d.far > 6) this.read(-1);
    this.wake();
  }
  private up(e: PointerEvent) {
    const d = this.drag;
    this.drag = null;
    if (!d || d.far > 8) return;
    const i = this.under(e);
    this.read(e.pointerType !== "mouse" && i === this.hovered ? -1 : i); // a second tap closes it
    if (i >= 0 && !this.still) this.cells[i]!.waveV -= 15; // pushed down, then the ripple spreads
    this.wake();
  }
}
