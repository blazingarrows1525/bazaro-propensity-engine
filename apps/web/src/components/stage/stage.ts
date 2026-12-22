import {
  CanvasTexture, Color, DirectionalLight, HemisphereLight, Mesh, NeutralToneMapping, PerspectiveCamera, PlaneGeometry, Raycaster, Scene, ShadowMaterial, SRGBColorSpace, Vector2, Vector3,
  VSMShadowMap, WebGLRenderer, type BufferGeometry, type Texture,
} from "three";
import { breathe } from "./breathe";
import { PRODUCTS } from "./cast";
import { formation, priceEdge, SIZES, underArch, type Formation, type Slot } from "./formations";
import { jellyMaterial, jellyShadow, jellyUniforms, type JellyUniforms } from "./jelly";
import { paintLabels, paintRelief } from "./labels";
import { bakeNoise } from "./noise";
import { Pace } from "./pace";
import { Pieces, type SceneState } from "./pieces";
import { MODELS } from "./products";
import { coarsely } from "./soft-geometry";
import { bakeStudio, studioLight } from "./studio";
import { Body, World, type Mood, type Rect } from "./world";

/**
 * The live scene behind the landing page. One transparent canvas covers the window, behind the text and above
 * the coloured sections. The page keeps an empty slot for every scene ([data-stage-slot]); the groceries live in
 * the slot nearest the middle of the window and jump to the next one as the visitor scrolls. Ordinary page
 * scrolling is never changed.
 */
export type StageData = {
  /** own-brand purchase rate per product, in PRODUCTS order, or null when results are withheld */ rates: readonly number[] | null;
  /** hit rate of each tenth of the ranked list, best first, or null */ tenths: readonly number[] | null;
  layerNames: readonly string[];
};
export type StageEvents = { ready: () => void; lost: () => void; touched: () => void };
type SlotBox = { name: Formation; el: HTMLElement; left: number; top: number; width: number; height: number; age: number; cast: number[] | undefined; ghosts: boolean };

const PX = 100; // CSS pixels per world unit
const FOV = 28;
const WALL = -1.6;
const MOODS: Record<Formation, Mood> = {
  haul: { pull: 26, calm: 0.42, float: 0.16, bump: true, shy: 1 },
  finale: { pull: 40, calm: 0.58, float: 0.12, bump: true, shy: 1 }, // firm: an overshoot would cross the heading below
  trio: { pull: 34, calm: 0.42, float: 0.09, bump: true, shy: 0.8 },
  bars: { pull: 95, calm: 0.52, float: 0, bump: false, shy: 0.12 },
  queue: { pull: 95, calm: 0.52, float: 0, bump: false, shy: 0.12 },
  belt: { pull: 120, calm: 0.62, float: 0, bump: false, shy: 0.1 },
  layers: { pull: 40, calm: 0.5, float: 0.05, bump: false, shy: 0.5 },
  stands: { pull: 90, calm: 0.5, float: 0, bump: false, shy: 0.12 },
};
/** The light of each scene: the colour its section throws back up, where the key lamp stands, how dark its shadow is. */
const LOOKS: Record<Formation, { ground: string; key: readonly [number, number, number]; shade: number }> = {
  // floating things: a lamp from the side, for shape
  haul: { ground: "#00694a", key: [-3.9, 5.8, 9], shade: 0.17 },
  trio: { ground: "#cfdcf2", key: [-3, 4.4, 9.4], shade: 0.15 },
  // standing things: more from the front, so the shadow stays behind them and off the text below
  finale: { ground: "#00694a", key: [-2.4, 2.6, 10], shade: 0.15 },
  bars: { ground: "#8fc7ff", key: [-2.2, 2.7, 10], shade: 0.13 },
  belt: { ground: "#8fe0b8", key: [-1.8, 2.8, 10], shade: 0.12 },
  layers: { ground: "#ff9f85", key: [-2.6, 3, 10], shade: 0.13 },
  stands: { ground: "#c9bdec", key: [-2.2, 2.4, 10], shade: 0.12 },
  queue: { ground: "#bda9ff", key: [-2.2, 2.6, 10], shade: 0.12 },
};
/** The parts of the scene that take a while to make on the processor. Nothing in them is on the graphics card yet. */
export type Parts = { labels: HTMLCanvasElement; relief: HTMLCanvasElement; geometries: BufferGeometry[]; pieces: Pieces };

/**
 * Makes those parts one short task at a time, so a click or a key never waits long while the scene gets ready.
 * Null when `stopped` says the page no longer wants the scene.
 */
export async function prepare(font: string, phone: boolean, soft: boolean, stopped: () => boolean): Promise<Parts | null> {
  const shaped = soft ? coarsely : <T>(make: () => T) => make();
  await bakeStudio();
  await bakeNoise();
  const labels = paintLabels(font, phone ? 1024 : 2048);
  await breathe();
  const relief = paintRelief(phone ? 512 : 1024);
  const geometries: BufferGeometry[] = [];
  for (const { id } of PRODUCTS) {
    await breathe();
    if (stopped()) return null;
    geometries.push(shaped(() => MODELS[id].geometry()));
  }
  await breathe();
  if (stopped()) return null;
  const pieces = shaped(() => new Pieces(phone || soft));
  await breathe();
  return stopped() ? null : { labels, relief, geometries, pieces };
}

/** Elements that keep the pointer for themselves: controls, and text people may want to select. */
const NOT_STAGE = "a,button,input,select,textarea,label,summary,p,h1,h2,h3,h4,li,dl,table,figure,[role=slider],[role=dialog],[data-stage-solid]";

export class Stage {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(FOV, 1, 1, 80);
  private readonly key = new DirectionalLight("#fff4e4", 2.5);
  private readonly sky = new HemisphereLight("#ffffff", "#c9d8ff", 0.8);
  /** where the light is going */ private readonly look = { ground: new Color("#c9d8ff"), key: new Vector3(-3.9, 5.8, 9), shade: 0.17 };
  private readonly wall: Mesh<PlaneGeometry, ShadowMaterial>;
  private readonly environment: Texture;
  private readonly labels: CanvasTexture;
  private readonly relief: CanvasTexture;
  private readonly products: { mesh: Mesh; u: JellyUniforms; body: Body }[];
  private readonly world: World;
  private readonly pieces: Pieces;
  private readonly tags = new Map<string, HTMLElement>();
  /** how wide each tag is, measured only when its words change */ private readonly widths = new Map<string, number>();
  private readonly ray = new Raycaster();
  private readonly ndc = new Vector2();
  private readonly observer: ResizeObserver;
  private readonly stop = new AbortController();
  private slots: SlotBox[] = [];
  private solids: { left: number; top: number; right: number; bottom: number }[] = [];
  private active: SlotBox | null = null;
  private size = { w: 1, h: 1 };
  private scroll = window.scrollY;
  private raf = 0;
  private last = 0;
  private readonly pace = new Pace();
  private detail = 1;
  private awake = 0;
  private paused = false;
  private dead = false;
  private compiled = false;
  private share = 10;
  private layer: number | null = null;
  private grab: { id: number; index: number; body: Body; offset: Vector3; depth: number; x: number; y: number; at: number; moved: boolean } | null = null;
  private hovered = -1;
  private pointer = { x: -1e4, y: -1e4, moved: false, over: false, fine: true };
  private read: { name: string; until: number } | null = null;
  private poked: { index: number; until: number } | null = null;
  private landed = new Set<number>();

  constructor(
    private readonly canvas: HTMLCanvasElement,
    /** opened by fit(), which already checked this device should run the scene */ context: WebGL2RenderingContext,
    private readonly overlay: HTMLElement,
    private readonly data: StageData,
    private readonly events: StageEvents,
    private readonly phone: boolean,
    parts: Parts,
    /** the context draws in software (the visitor asked for the scene anyway) */ soft = false,
  ) {
    this.renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true, powerPreference: "default" });
    const { renderer, scene } = this;
    renderer.toneMapping = NeutralToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = VSMShadowMap;
    this.environment = studioLight();
    scene.environment = this.environment;
    scene.environmentIntensity = 0.78;

    const { key } = this;
    key.position.set(-3.9, 5.8, 9);
    key.castShadow = true;
    key.shadow.mapSize.setScalar(phone ? 1024 : 2048);
    key.shadow.radius = phone ? 5 : 9;
    key.shadow.blurSamples = phone ? 8 : 14;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    this.wall = new Mesh(new PlaneGeometry(1, 1), new ShadowMaterial({ opacity: 0.17, color: "#0a1040" }));
    this.wall.position.z = WALL;
    this.wall.receiveShadow = true;
    scene.add(key, key.target, this.sky, this.wall);
    if (soft) {
      // drawn in software: fewer pixels and no shadows from the start, or each frame would take a third of a second
      this.detail = 0.6;
      key.castShadow = false;
      this.wall.visible = false;
    }

    this.labels = new CanvasTexture(parts.labels);
    this.labels.colorSpace = SRGBColorSpace;
    this.labels.anisotropy = soft ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
    this.relief = new CanvasTexture(parts.relief);
    this.products = PRODUCTS.map(({ id }, i) => {
      const model = MODELS[id];
      const geometry = parts.geometries[i]!;
      const box = geometry.boundingBox!;
      const u = jellyUniforms(box.min.y, box.max.y - box.min.y);
      const mesh = new Mesh(geometry, jellyMaterial(u, { map: this.labels, relief: this.relief, simple: phone || soft }));
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.customDepthMaterial = jellyShadow(u);
      scene.add(mesh);
      return { mesh, u, body: new Body(model.bumpers, i * 1.7 + 0.4) };
    });
    this.world = new World(this.products.map((p) => p.body));
    this.pieces = parts.pieces;
    this.pieces.all.forEach((p) => scene.add(p.group));

    const { signal } = this.stop;
    const on = <K extends keyof WindowEventMap>(type: K, fn: (e: WindowEventMap[K]) => void, passive = true) => window.addEventListener(type, fn, { signal, passive });
    on("pointermove", (e) => this.move(e));
    on("pointerdown", (e) => this.down(e));
    on("pointerup", (e) => this.up(e));
    on("pointercancel", (e) => this.up(e, true));
    on("scroll", () => this.wake());
    on("selectstart" as keyof WindowEventMap, (e) => this.grab && e.preventDefault(), false);
    document.addEventListener("visibilitychange", () => this.wake(), { signal });
    document.documentElement.addEventListener("pointerleave", () => (this.pointer.over = false), { signal });
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.dispose();
      events.lost();
    }, { signal });
    this.observer = new ResizeObserver(() => this.measure());
    this.observer.observe(document.body);
    this.observer.observe(canvas);
    this.measure();

    // compile everything before the first frame, so nothing stutters when a new scene appears
    this.pieces.all.forEach((p) => (p.group.visible = true));
    void renderer.compileAsync(scene, this.camera).then(() => {
      if (this.dead) return;
      this.compiled = true;
      this.pick(true);
      this.wake();
      events.ready();
    });
  }

  // ------------------------------------------------------------------ what the page can ask for
  setPaused(paused: boolean) {
    this.paused = paused;
    this.wake();
  }
  /** Moves the gold gate (chapter 5), in percent. */
  setShare(share: number) {
    this.share = share;
    this.dress();
    this.wake();
  }
  /** Slides one layer of the carton out (chapter 3), or none. */
  setLayer(layer: number | null) {
    this.layer = layer;
    this.wake();
  }
  /** The page around the stage changed: look for its slots again. */
  refresh() {
    this.measure();
  }
  poke(index: number) {
    const body = this.products[index]?.body;
    if (!body) return;
    const from = body.p.clone().setZ(body.p.z + 1);
    body.pokeFrom(from, new Vector3(0.1, 0.35, -0.9).normalize(), 1);
    body.v.y += 5;
    this.say(index);
    this.wake();
  }

  dispose() {
    if (this.dead) return;
    this.dead = true;
    cancelAnimationFrame(this.raf);
    this.stop.abort();
    this.observer.disconnect();
    document.documentElement.style.cursor = "";
    this.tags.forEach((t) => t.remove());
    this.products.forEach(({ mesh }) => {
      mesh.geometry.dispose();
      (mesh.material as { dispose(): void }).dispose();
      mesh.customDepthMaterial?.dispose();
    });
    this.pieces.dispose();
    this.wall.geometry.dispose();
    this.wall.material.dispose();
    this.labels.dispose();
    this.relief.dispose();
    this.environment.dispose();
    this.key.shadow.map?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss(); // give the drawing context back now, not whenever memory is next cleaned
  }

  // ------------------------------------------------------------------ page geometry
  private measure() {
    if (this.dead) return;
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    this.size = { w, h };
    // sharp on good screens, but never more than about three million pixels a frame
    const ratio = Math.min(window.devicePixelRatio || 1, this.phone ? 1.6 : 2, Math.sqrt(3.2e6 / (w * h))) * this.detail;
    this.renderer.setPixelRatio(Math.max(0.6, ratio));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.position.z = h / PX / 2 / Math.tan((FOV * Math.PI) / 360); // the plane z = 0 maps one to one to CSS pixels
    this.camera.updateProjectionMatrix();
    this.wall.scale.set((w / PX) * 1.4, (h / PX) * 1.4, 1);
    Object.assign(this.key.shadow.camera, { left: -w / PX / 2 - 1.2, right: w / PX / 2 + 1.2, top: h / PX / 2 + 1.6, bottom: -h / PX / 2 - 1.6, near: 1, far: 26 });
    this.key.shadow.camera.updateProjectionMatrix();

    const top = window.scrollY;
    const box = (el: Element) => el.getBoundingClientRect();
    const old = new Map(this.slots.map((s) => [s.el, s]));
    this.slots = [...document.querySelectorAll<HTMLElement>("[data-stage-slot]")].flatMap((el) => {
      const r = box(el);
      if (!r.width || !r.height) return [];
      const slot = { name: el.dataset.stageSlot as Formation, el, left: r.left, top: r.top + top, width: r.width, height: r.height, age: old.get(el)?.age ?? 0,
        cast: el.dataset.cast?.split(",").map((id) => PRODUCTS.findIndex((p) => p.id === id)), ghosts: "ghosts" in el.dataset };
      return [slot];
    });
    this.solids = [...document.querySelectorAll("[data-stage-solid]")].map((el) => {
      const r = box(el);
      return { left: r.left, top: r.top + top, right: r.right, bottom: r.bottom + top };
    });
    if (this.active) this.active = this.slots.find((s) => s.el === this.active!.el) ?? null;
    this.wake();
  }
  private worldX = (px: number) => (px - this.size.w / 2) / PX;
  private worldY = (py: number) => (this.size.h / 2 - py) / PX;
  private place(s: SlotBox) {
    return { x: this.worldX(s.left + s.width / 2), y: this.worldY(s.top + s.height / 2 - this.scroll), slot: { w: s.width / PX, h: s.height / PX } satisfies Slot };
  }

  // ------------------------------------------------------------------ which scene is on
  private pick(first = false) {
    const line = this.scroll + this.size.h * 0.56;
    let best: SlotBox | null = null;
    let nearest = Infinity;
    for (const s of this.slots) {
      const away = Math.max(0, s.top - line, line - (s.top + s.height)) + Math.abs(s.top + s.height / 2 - line) * 0.02;
      const score = away - (s === this.active ? this.size.h * 0.07 : 0); // stays put near a border
      if (score < nearest) [nearest, best] = [score, s];
    }
    if (!best || best === this.active) return;
    this.active = best;
    best.age = 0;
    this.landed.clear();
    this.world.mood = MOODS[best.name];
    const { ground, key, shade } = LOOKS[best.name];
    this.look.ground.set(ground);
    this.look.key.set(...key);
    this.look.shade = shade;
    this.relight(first ? 1 : 0);
    this.dress();
    this.aim();
    const { bodies } = this.world;
    const from = this.place(best);
    bodies.forEach((b, i) => {
      if (b.scale < 0.05 && b.home.scale > 0) {
        // back from off stage: pops up near its place instead of flying in from its old one
        b.p.set(b.home.x, b.home.y - 0.6, 0);
        b.v.set(0, 7, 0);
      }
      if (first && best.name === "haul") {
        // the opening: everything bursts out of one point
        b.p.set(from.x + Math.cos(i * 2.4) * 0.3, from.y + Math.sin(i * 2.4) * 0.3, 0);
        b.v.set(Math.cos(i * 2.4) * 9, Math.sin(i * 2.4) * 9, 2);
        b.scale = 0;
        return;
      }
      // the trip starts at the edge of the window at most, so nothing crosses three screens to arrive
      const reach = this.size.h / PX / 2 + 1.6;
      b.p.y = Math.min(reach, Math.max(-reach, b.p.y));
      b.v.x += Math.sin(i * 5.3) * 3;
      b.w.set(Math.sin(i) * 5, Math.cos(i * 2) * 5, Math.sin(i * 3) * 4);
    });
  }
  /** Colour and hatching that belong to a scene. */
  private dress() {
    const name = this.active?.name;
    this.world.bodies.forEach((b, i) => {
      b.ghostTo = (name === "stands" && i >= 6) || this.active?.ghosts ? 1 : 0;
      b.dimTo = name === "queue" && (i + 1) * 10 > this.share ? 1 : 0;
    });
  }
  private values(s: SlotBox) {
    if (s.name === "queue") return this.data.tenths;
    // "every basket the same" first; then the bars spring to what the data says
    return s.name === "bars" && s.age > 1.15 ? this.data.rates : null;
  }
  /** Eases the light towards the scene's own. */
  private relight(k: number) {
    this.sky.groundColor.lerp(this.look.ground, k);
    this.key.position.lerp(this.look.key, k);
    this.wall.material.opacity += (this.look.shade - this.wall.material.opacity) * k;
  }
  private aim() {
    const s = this.active;
    if (!s) return;
    const { x, y, slot } = this.place(s);
    formation(s.name, slot, { values: this.values(s), time: s.age, ...(s.cast ? { cast: s.cast } : {}) }).forEach((h, i) => {
      this.world.bodies[i]!.setHome({ ...h, x: h.x + x, y: h.y + y });
    });
  }

  // ------------------------------------------------------------------ the loop
  private wake() {
    this.awake = 3;
    if (!this.raf && !this.dead && this.compiled) this.raf = requestAnimationFrame(this.frame);
  }
  private inView() {
    const margin = this.size.h * 0.35;
    return this.slots.some((s) => s.top - this.scroll < this.size.h + margin && s.top + s.height - this.scroll > -margin);
  }
  private frame = (now: number) => {
    this.raf = 0;
    if (this.dead || document.hidden) return;
    const gap = now - this.last;
    // 60 frames a second when nobody is touching it, up to 120 when someone is
    if (gap < (this.awake > 0 ? 7.6 : 15.2)) {
      this.raf = requestAnimationFrame(this.frame);
      return;
    }
    const dt = gap > 1000 ? 0.016 : Math.min(0.25, gap / 1000); // after a pause the scene goes on where it was
    this.last = now;
    this.awake -= dt;

    const scroll = window.scrollY;
    const moved = (scroll - this.scroll) / PX;
    this.scroll = scroll;
    if (!this.inView()) {
      if (this.canvas.style.visibility !== "hidden") {
        this.canvas.style.visibility = this.overlay.style.visibility = "hidden";
        this.renderer.clear();
      }
      return; // the next scroll wakes it
    }
    this.canvas.style.visibility = this.overlay.style.visibility = "";
    this.pick();
    for (const s of this.slots) s.age += this.paused ? 0 : dt;
    this.aim();

    const { bodies } = this.world;
    if (this.paused) bodies.forEach((b) => b.settle());
    else {
      // they ride along with the page, a little late: the lag is the wobble
      for (const b of bodies) {
        b.p.y += moved * 0.84;
        b.squashV -= Math.max(-6, Math.min(6, moved * 7));
      }
      const settled = this.active !== null && this.active.age > 1.5;
      if (this.active) this.world.mood = settled ? MOODS[this.active.name] : { ...MOODS[this.active.name], bump: false };
      this.world.solids = !this.phone && this.active?.name === "haul" && this.active.age > 1.6 ? this.solids.map(this.toWorld) : [];
      this.feel(dt);
      this.world.step(dt);
      this.land();
    }
    this.relight(1 - Math.exp(-3.2 * dt));
    this.draw(dt);
    this.watch(gap);
    if (!this.paused || this.awake > 0) this.raf = requestAnimationFrame(this.frame);
  };
  private toWorld = (r: { left: number; top: number; right: number; bottom: number }): Rect => ({
    x0: this.worldX(r.left), x1: this.worldX(r.right), y0: this.worldY(r.bottom - this.scroll), y1: this.worldY(r.top - this.scroll),
  });

  private draw(dt: number) {
    for (const { mesh, u, body } of this.products) {
      mesh.visible = body.scale > 0.02;
      if (!mesh.visible) continue;
      mesh.position.copy(body.p);
      mesh.quaternion.copy(body.q);
      mesh.scale.setScalar(body.scale);
      u.uBend.value.copy(body.bend);
      u.uSquash.value = body.squash;
      u.uPoke.value.set(body.pokeAt.x, body.pokeAt.y, body.pokeAt.z, body.poke);
      u.uDim.value = body.dim;
      u.uGhost.value = body.ghost;
    }
    const p = this.pieces;
    const state = (name: Formation): SceneState => {
      const s = this.slots.find((x) => x.name === name);
      if (!s) return { slot: { w: 1, h: 1 }, x: 0, y: 1e3, on: false, values: null, share: this.share, layer: null, age: 0 };
      const near = s.top - this.scroll < this.size.h * 0.96 && s.top + s.height - this.scroll > 0;
      return { ...this.place(s), on: near, values: this.values(s), share: this.share, layer: this.layer, age: s.age };
    };
    const step = this.paused ? 0.5 : dt;
    p.bars.update(step, state("bars"));
    p.belt.update(step, state("belt"));
    p.layers.update(step, state("layers"));
    p.stands.update(step, state("stands"));
    const queue = state("queue");
    p.queue.update(step, queue);
    p.gate.update(step, queue);
    this.write();
    this.renderer.render(this.scene, this.camera);
  }

  /** Products arriving on their bar push it; products under the arch get read. */
  private land() {
    const name = this.active?.name;
    this.world.bodies.forEach((b, i) => {
      if (name === "bars" || name === "queue") {
        const near = Math.abs(b.p.x - b.home.x) < 0.2 && Math.abs(b.p.y - b.home.y) < 0.25;
        if (near && !this.landed.has(i)) {
          this.landed.add(i);
          this.pieces[name].knock(i, Math.min(1.6, Math.abs(b.v.y) * 0.12));
          b.squashV -= Math.min(5, Math.abs(b.v.y) * 0.5);
        }
      } else if (name === "belt") {
        const under = underArch(b, this.active ? this.place(this.active).x : 0);
        if (under && !this.landed.has(i)) {
          this.landed.add(i);
          b.squashV += 3.4;
          this.pieces.belt.scanned();
          this.read = { name: PRODUCTS[i]!.name, until: performance.now() + 1500 };
        } else if (!under) this.landed.delete(i);
      }
    });
  }

  /** Lowers the detail, then drops the shadows, if frames keep taking too long. */
  private watch(gap: number) {
    if (!this.pace.tooSlow(gap)) return;
    if (this.detail > 0.6) {
      this.detail *= 0.78;
      this.measure();
    } else if (this.key.castShadow) {
      this.key.castShadow = false;
      this.wall.visible = false;
    }
  }

  // ------------------------------------------------------------------ hands
  private castTo(x: number, y: number) {
    this.ndc.set((x / this.size.w) * 2 - 1, 1 - (y / this.size.h) * 2);
    this.ray.setFromCamera(this.ndc, this.camera);
    return this.ray.ray;
  }
  private onPlane(x: number, y: number, z: number, out = new Vector3()) {
    const { origin, direction } = this.castTo(x, y);
    return out.copy(origin).addScaledVector(direction, (z - origin.z) / direction.z);
  }
  private forStage = (e: Event) => !(e.target instanceof Element && e.target.closest(NOT_STAGE));

  private move(e: PointerEvent) {
    this.pointer = { x: e.clientX, y: e.clientY, moved: true, over: this.forStage(e), fine: e.pointerType !== "touch" };
    const g = this.grab;
    if (g && g.id === e.pointerId) {
      if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > 8) g.moved = true;
      if (g.moved) this.onPlane(e.clientX, e.clientY, g.depth, g.body.held ?? (g.body.held = new Vector3())).add(g.offset);
    }
    this.wake();
  }
  private down(e: PointerEvent) {
    if (e.button !== 0 || this.paused || !this.forStage(e)) return;
    const { origin, direction } = this.castTo(e.clientX, e.clientY);
    // the cursor said "grab": a product that has drifted a frame's worth since then is still taken
    const promised = e.pointerType === "mouse" && this.hovered >= 0 ? this.world.bodies[this.hovered] : undefined;
    const hit = this.world.pick(origin, direction) ?? (promised ? { body: promised, index: this.hovered, point: promised.p.clone() } : null);
    if (!hit) return;
    const depth = Math.max(hit.body.p.z, 0.9);
    this.grab = {
      id: e.pointerId, index: hit.index, body: hit.body, depth, x: e.clientX, y: e.clientY, at: performance.now(), moved: false,
      offset: hit.body.p.clone().setZ(depth).sub(this.onPlane(e.clientX, e.clientY, depth)),
    };
    // the finger sinks in at once: the answer must not wait for the finger to lift
    hit.body.pokeFrom(hit.point, direction.clone(), 0.75);
    this.say(hit.index);
    this.events.touched();
    this.wake();
  }
  private up(e: PointerEvent, cancelled = false) {
    const g = this.grab;
    if (!g || g.id !== e.pointerId) return;
    this.grab = null;
    if (g.moved && !cancelled) g.body.release();
    else {
      g.body.held = null;
      if (!cancelled) g.body.v.y += 3.4; // a tap makes it hop
    }
    this.wake();
  }
  /** What the pointer does to the world this frame: push, hover, cursor. */
  private feel(dt: number) {
    const { pointer, world } = this;
    const [x, y] = [this.worldX(pointer.x), this.worldY(pointer.y)];
    const p = world.pointer;
    const blend = 1 - Math.exp(-14 * dt);
    p.vx += ((pointer.moved ? (x - p.x) / dt : 0) - p.vx) * blend;
    p.vy += ((pointer.moved ? (y - p.y) / dt : 0) - p.vy) * blend;
    [p.x, p.y] = [x, y];
    // only a moving pointer pushes: a resting hand can reach out and take hold
    p.near = pointer.fine && pointer.over && !this.grab && Math.hypot(p.vx, p.vy) > 1.4;
    // every frame, not only when the pointer moves: the products drift under a resting hand, and the cursor must tell the truth
    if (pointer.fine) {
      const { origin, direction } = this.castTo(pointer.x, pointer.y);
      const hit = pointer.over ? world.pick(origin, direction) : null;
      const index = hit?.index ?? -1;
      if (index !== this.hovered) {
        if (hit && !this.grab) hit.body.squashV -= 1.7;
        this.hovered = index;
      }
    }
    pointer.moved = false;
    const cursor = this.grab ? "grabbing" : this.hovered >= 0 && pointer.over ? "grab" : "";
    if (document.documentElement.style.cursor !== cursor) document.documentElement.style.cursor = cursor;
  }

  // ------------------------------------------------------------------ words on the scene (all of them are also in the page's own text)
  private say(index: number) {
    this.poked = { index, until: performance.now() + 3200 };
  }
  private readonly point = new Vector3();
  private tag(id: string, kind: string, text: string, note: string, x: number, y: number, z: number, side: "top" | "left" | "face") {
    let el = this.tags.get(id);
    if (!el) {
      el = document.createElement("div");
      el.className = `stage-tag stage-tag-${kind}`;
      el.append(document.createElement("strong"), document.createElement("span"));
      this.overlay.append(el);
      this.tags.set(id, el);
    }
    const [strong, span] = el.children as unknown as [HTMLElement, HTMLElement];
    if (strong.textContent !== text || span.textContent !== note) {
      strong.textContent = text;
      span.textContent = note;
      this.widths.set(id, el.offsetWidth);
    }
    this.point.set(x, y, z).project(this.camera);
    const wide = this.widths.get(id) ?? 0;
    const left = side === "left" ? wide : wide / 2; // how far the tag reaches to the left of its point
    const px = Math.min(this.size.w - (wide - left) - 8, Math.max(left + 8, (this.point.x * 0.5 + 0.5) * this.size.w)); // never off the screen
    const py = (0.5 - this.point.y * 0.5) * this.size.h;
    el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) ${{ top: "translate(-50%, -100%)", left: "translate(-100%, -50%)", face: "translate(-50%, -50%)" }[side]}`;
    el.dataset.seen = "1";
  }
  private write() {
    this.tags.forEach((t) => (t.dataset.seen = ""));
    const s = this.active;
    const { bodies } = this.world;
    const top = (i: number) => bodies[i]!.p.y + (SIZES[i]!.h / 2) * bodies[i]!.scale + 0.1;
    if (s?.name === "bars" && this.data.rates && s.age > 1.5) {
      const { x, y, slot } = this.place(s);
      bodies.forEach((b, i) => {
        const rate = `${Math.round(this.data.rates![i]! * 100)}%`;
        if (i < 6) return this.tag(`rate-${i}`, "rate", rate, "", b.p.x, top(i), b.p.z, "top");
        const at = priceEdge(slot, this.data.rates, i);
        this.tag(`rate-${i}`, "rate", rate, "", x + at.x, y + at.y, at.z, "face");
      });
    }
    if (s?.name === "layers" && s.age > 1.2) {
      const { x, y, slot } = this.place(s);
      this.data.layerNames.forEach((name, i) => {
        const [dx, dy] = this.pieces.layers.edge(i, slot);
        this.tag(`layer-${i}`, "layer", name, "", x + dx, y + dy, 0.4, "left");
      });
    }
    if (s?.name === "belt" && this.read && performance.now() < this.read.until) {
      const { x, y, slot } = this.place(s);
      this.tag("read", "read", `✓ ${this.read.name}`, "", x, y + slot.h * 0.24, 0, "top");
    }
    if (this.poked && performance.now() > this.poked.until) this.poked = null;
    if (this.poked) {
      const { index } = this.poked;
      const rate = this.data.rates?.[index];
      const b = bodies[index]!;
      if (b.scale > 0.05) this.tag("poke", "poke", PRODUCTS[index]!.name, rate == null ? "" : `${Math.round(rate * 100)}% own-brand purchase rate`, b.p.x, top(index), b.p.z, "top");
    }
    this.tags.forEach((t, id) => {
      if (t.dataset.seen) return;
      t.remove();
      this.tags.delete(id);
    });
  }
}
