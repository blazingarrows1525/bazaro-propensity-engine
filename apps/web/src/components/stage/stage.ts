import {
  CanvasTexture, Color, DirectionalLight, Euler, Group, HemisphereLight, Mesh, NeutralToneMapping, PerspectiveCamera, Quaternion, Raycaster, Scene, SRGBColorSpace, Vector2, Vector3,
  VSMShadowMap, WebGLRenderer, type BufferGeometry, type Texture,
} from "three";
import { breathe } from "./breathe";
import { PRODUCTS } from "./cast";
import { Floor, LAMP } from "./floor";
import { formation, NARROW, priceEdge, scenery, SIZES, underArch, type Formation, type Scenery, type Slot } from "./formations";
import { jellyMaterial, jellyShadow, jellyUniforms, type JellyUniforms } from "./jelly";
import { paintLabels, paintRelief } from "./labels";
import { bakeNoise } from "./noise";
import { Pace } from "./pace";
import { Pieces, type SceneState } from "./pieces";
import { MODELS } from "./products";
import { coarsely } from "./soft-geometry";
import { bakeStudio, studioLight } from "./studio";
import { Body, World, type Box } from "./world";

/**
 * The live scene behind the page's words. One transparent canvas covers the window, above the coloured sections and
 * behind the text. The page keeps a slot for every scene ([data-stage-slot]) with a picture of an empty set in it: a
 * shelf, a counter, the shop behind. The groceries live in the slot nearest the middle of the window and jump to the
 * next one as the visitor scrolls. Each slot is drawn through the very eye its picture was taken with, so that what
 * is live stands on the boards of the picture. Ordinary page scrolling is never changed.
 */
export type StageData = {
  /** own-brand purchase rate per product, in PRODUCTS order, or null when results are withheld */ rates: readonly number[] | null;
  /** hit rate of each tenth of the ranked list, best first, or null */ tenths: readonly number[] | null;
  layerNames: readonly string[];
};
export type StageEvents = { ready: () => void; lost: () => void; touched: () => void };
type Frame = { left: number; top: number; width: number; height: number; round: number };
type SlotBox = {
  name: Formation; el: HTMLElement; left: number; top: number; width: number; height: number; age: number; cast: number[] | undefined; ghosts: boolean;
  slot: Slot; set: Scenery; /** the picture's own box, from the slot's top left corner */ frame: Frame; tilt: Quaternion;
};

const PX = 100; // CSS pixels per world unit
/** What each section throws back up. */
const GROUND: Record<Formation, string> = { haul: "#7d6a4c", finale: "#7d6a4c", trio: "#b7a88f", bars: "#a5865f", belt: "#6d7690", layers: "#b98a64", stands: "#8f8674", queue: "#c4b192" };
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
  private readonly camera = new PerspectiveCamera();
  /** everything that stands in a set: turned the way that set was seen */ private readonly stand = new Group();
  private readonly crew = new Group();
  private readonly floor = new Floor();
  private readonly key = new DirectionalLight("#fff1de", 3.5);
  private readonly sky = new HemisphereLight("#ffffff", "#a5865f", 0.34);
  /** where the light from below is going */ private readonly ground = new Color("#a5865f");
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
  private readonly level = new Quaternion();
  private readonly observer: ResizeObserver;
  private readonly stop = new AbortController();
  private slots: SlotBox[] = [];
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
  private pointer = { x: -1e4, y: -1e4, px: -1e4, py: -1e4, moved: false, over: false, fine: true };
  private read: { name: string; until: number } | null = null;
  private poked: { index: number; until: number } | null = null;
  private landed = new Set<number>();
  private speed = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    /** opened by fit(), which already checked this device should run the scene */ context: WebGL2RenderingContext,
    private readonly overlay: HTMLElement,
    private readonly data: StageData,
    private readonly events: StageEvents,
    private readonly phone: boolean,
    parts: Parts,
    /** settled when the pictures of the sets are there to be shown */ sets: Promise<unknown>,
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
    scene.environmentIntensity = 0.62;

    renderer.autoClear = false;
    const { key } = this;
    key.castShadow = !soft;
    key.shadow.mapSize.setScalar(phone ? 512 : 1024);
    key.shadow.radius = phone ? 5 : 8;
    key.shadow.blurSamples = phone ? 8 : 16;
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.02;
    this.stand.add(this.crew, this.floor.boards, this.floor.patches);
    scene.add(key, key.target, this.sky, this.stand);
    this.camera.matrixAutoUpdate = false;
    if (soft) this.detail = 0.6; // drawn in software: fewer pixels and no shadows from the start, or each frame would take a third of a second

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
      this.crew.add(mesh);
      return { mesh, u, body: new Body({ ...SIZES[i]!, kind: model.kind, soft: model.soft }, i * 1.7 + 0.4) };
    });
    this.world = new World(this.products.map((p) => p.body));
    this.pieces = parts.pieces;
    this.pieces.all.forEach((p) => this.stand.add(p.group));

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
    void Promise.all([renderer.compileAsync(scene, this.camera), sets]).then(() => {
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
    if (!body || body.scale < 0.05) return;
    body.pokeFrom(body.p.clone().add(new Vector3(0, (SIZES[index]!.h / 3) * body.scale, 1)), new Vector3(0.1, 0, -0.9).normalize(), 0.3);
    body.v.y += 4.5;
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
    this.floor.dispose();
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
    const top = window.scrollY;
    const box = (el: Element) => el.getBoundingClientRect();
    const old = new Map(this.slots.map((s) => [s.el, s]));
    this.slots = [...document.querySelectorAll<HTMLElement>("[data-stage-slot]")].flatMap((el) => {
      const r = box(el);
      if (!r.width || !r.height) return [];
      const name = el.dataset.stageSlot as Formation;
      const slot: Slot = { w: r.width / PX, h: r.height / PX, narrow: !!NARROW[name] && window.matchMedia(NARROW[name]).matches };
      const set = scenery(name, slot);
      // the opening's picture is wider than its slot: only the shelf, inside the slot, takes shadows
      const seen = name === "haul" ? el : (el.querySelector(".stage-window") ?? el);
      const f = seen.getBoundingClientRect();
      const frame = { left: f.left - r.left, top: f.top - r.top, width: f.width, height: f.height, round: parseFloat(getComputedStyle(seen).borderTopLeftRadius) || 0 };
      return [{
        name, el, left: r.left, top: r.top + top, width: r.width, height: r.height, age: old.get(el)?.age ?? 0, slot, set, frame, ghosts: "ghosts" in el.dataset,
        cast: el.dataset.cast?.split(",").map((id) => PRODUCTS.findIndex((p) => p.id === id)), tilt: new Quaternion().setFromEuler(new Euler(set.tilt[0], set.tilt[1], 0)),
      }];
    });
    if (this.active) {
      this.active = this.slots.find((s) => s.el === this.active!.el) ?? null;
      this.furnish();
      if (this.compiled) this.draw(); // now, not in the next frame: its new size has emptied the canvas
    }
    this.wake();
  }
  /** The middle of a slot on the screen, in CSS pixels. */
  private middle(s: SlotBox) {
    return [s.left + s.width / 2, s.top + s.height / 2 - this.scroll] as const;
  }
  /** Puts the eye where the photographer stood: straight in front of the scene's middle, whatever part of the window that is. */
  private see(s: SlotBox) {
    const { camera, size } = this;
    const [x, y] = this.middle(s);
    const far = s.set.eye * s.slot.h;
    const k = 1.5 / far / PX;
    camera.projectionMatrix.makePerspective(-x * k, (size.w - x) * k, y * k, (y - size.h) * k, 1.5, far + 30);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.matrix.makeTranslation(0, 0, far);
    camera.matrixWorldNeedsUpdate = true;
    camera.updateMatrixWorld();
    this.stand.quaternion.copy(s.tilt);
    this.stand.updateMatrixWorld();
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
    const old = this.active;
    this.active = best;
    best.age = 0;
    this.landed.clear();
    this.ground.set(GROUND[best.name]);
    if (first) this.sky.groundColor.copy(this.ground);
    this.furnish();
    this.dress();
    this.aim();
    this.travel(old, best);
  }
  /** What the active scene has to stand on. */
  private furnish() {
    const { world, active } = this;
    if (!active) return;
    const { set, slot, name } = active;
    world.mood = name === "belt" ? { stands: false, pull: 120, calm: 0.62 } : { stands: set.stands, pull: 60, calm: 0.6 };
    world.boxes = set.boxes;
    world.floor = -slot.h / 2 - 3;
    world.ceiling = slot.h / 2 + 2;
  }
  /** Everything keeps its place on the screen while the set around it changes, then jumps to where it belongs. */
  private travel(old: SlotBox | null, s: SlotBox) {
    const { bodies } = this.world;
    if (!old) {
      // the picture shows them standing there already: the live ones take over, then a ripple goes through the row
      bodies.forEach((b) => {
        b.settle();
        b.state = this.world.mood.stands ? "loose" : "held up";
        if (b.scale > 0.05 && this.world.mood.stands) this.world.launch(b, { hop: 0.22 * b.scale + 0.06, delay: 0.55 + (b.p.x / s.slot.w + 0.5) * 0.7 - b.p.y * 0.03 });
      });
      return;
    }
    const [from, to] = [this.middle(old), this.middle(s)];
    const [far, near] = [old.set.eye * old.slot.h, s.set.eye * s.slot.h];
    const [dx, dy] = [(from[0] - to[0]) / PX, (to[1] - from[1]) / PX];
    const back = s.tilt.clone().invert();
    const top = to[1] / PX; // the window's upper edge, and below it the lower one, as seen from the new middle
    const edge = this.size.h / PX;
    const shelf = s.name === "haul" || s.name === "finale" || s.name === "trio";
    const order = bodies.map((b, i) => [b.home.x, i] as const).sort((a, b) => a[0] - b[0]).map(([, i]) => i);
    bodies.forEach((b, i) => {
      const { p } = b;
      p.applyQuaternion(old.tilt);
      const k = far / (far - p.z);
      // the trip starts at the edge of the window at most, so nothing crosses three screens to arrive
      const [x, y] = [p.x * k + dx, Math.min(top + 1.4, Math.max(top - edge - 1.4, p.y * k + dy))];
      const z = Math.min(p.z, near * 0.4);
      p.set((x * (near - z)) / near, (y * (near - z)) / near, z).applyQuaternion(back);
      b.q.premultiply(old.tilt).premultiply(back);
      b.held = null;
      if (b.scale < 0.05) p.set(b.home.x, b.home.y + 1.6, b.home.z + 0.8); // from off stage: it drops in near its place
      const steps = order.indexOf(i);
      this.world.launch(b, { delay: b.home.scale ? steps * 0.05 : 0, hop: shelf ? 0.3 : 0.9, bulge: shelf ? s.set.boxes[0]!.d * 0.5 + 1.7 : 0.8, turns: b.home.scale ? [0, 1, -1][i % 3]! : 0 });
    });
    this.grab = null;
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
  private aim() {
    const s = this.active;
    if (!s) return;
    formation(s.name, s.slot, { values: this.values(s), time: s.age, ...(s.cast ? { cast: s.cast } : {}) }).forEach((h, i) => this.world.bodies[i]!.setHome(h));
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
    const speed = (scroll - this.scroll) / PX / dt;
    const jolt = Math.abs(speed - this.speed);
    this.speed = speed;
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
    // a paused scene goes straight to where everything ends up
    const step = this.paused ? 0.5 : dt;
    for (const p of this.pieces.all) p.update(step, this.state(p.scene));
    if (this.paused) bodies.forEach((b) => b.settle());
    else {
      const bars = this.bars();
      this.world.boxes = bars.length ? [...this.active!.set.boxes, ...bars] : (this.active?.set.boxes ?? []);
      // scrolling shakes the shelf: the harder it starts or stops, the more everything on it hops
      if (jolt > 9 && (this.active?.age ?? 0) > 1.2) this.world.jolt(Math.min(2.6, jolt * 0.045));
      this.feel(dt);
      this.world.step(dt);
      this.land();
    }
    this.sky.groundColor.lerp(this.ground, 1 - Math.exp(-3.2 * dt));
    this.watch(gap); // before drawing: a canvas that changes its size is empty until it is drawn again
    this.draw();
    if (!this.paused || this.awake > 0) this.raf = requestAnimationFrame(this.frame);
  };
  private bars(): readonly Box[] {
    const name = this.active?.name;
    return name === "bars" || name === "queue" ? this.pieces[name].boxes : [];
  }
  private state(name: Formation): SceneState {
    const s = this.slots.find((x) => x.name === name);
    if (!s) return { slot: { w: 1, h: 1 }, on: false, values: null, share: this.share, layer: null, age: 0 };
    return { slot: s.slot, on: this.shows(s), values: this.values(s), share: this.share, layer: this.layer, age: s.age };
  }
  private shows = (s: SlotBox) => s.top - this.scroll < this.size.h * 0.98 && s.top + s.height - this.scroll > 0;

  /** One pass for every slot on the screen, each through its own eye; the one with the groceries comes last. */
  private draw() {
    const { renderer, floor, key, active } = this;
    for (const { mesh, u, body } of this.products) {
      mesh.visible = body.scale > 0.02;
      if (!mesh.visible) continue;
      mesh.position.copy(body.p);
      mesh.quaternion.copy(body.q);
      mesh.scale.setScalar(body.scale);
      mesh.castShadow = mesh.receiveShadow = body.ghost < 0.5; // what is simulated throws no shadow, and here only what takes none throws none
      u.uBend.value.copy(body.bend);
      u.uSquash.value = body.squash;
      u.uPoke.value.set(body.pokeAt.x, body.pokeAt.y, body.pokeAt.z, body.poke);
      u.uDim.value = body.dim;
      u.uGhost.value = body.ghost;
    }
    const ratio = renderer.getPixelRatio();
    renderer.clear();
    for (const s of [...this.slots.filter((x) => x !== active && this.shows(x)), ...(active ? [active] : [])]) {
      this.crew.visible = s === active;
      let live = s === active;
      for (const p of this.pieces.all) {
        const mine = p.scene === s.name;
        p.group.visible = mine && p.shown.value > 0.01;
        live ||= p.group.visible;
      }
      if (!live) continue; // only the picture of an empty shelf: nothing to draw on it
      this.see(s);
      const { w, h } = s.slot;
      floor.lay(s.set.boxes);
      const [x, y] = [s.left + s.frame.left + s.frame.width / 2, s.top - this.scroll + s.frame.top + s.frame.height / 2];
      floor.frame.value.set(x * ratio, (this.size.h - y) * ratio, (s.frame.width / 2) * ratio, (s.frame.height / 2) * ratio);
      floor.round.value = s.frame.round * ratio;
      const bars = s.name === "bars" || s.name === "queue" ? this.pieces[s.name].boxes : [];
      floor.touch(s === active ? this.world.bodies : [], s.set.boxes, bars, s.set.boxes[0] ? s.set.boxes[0].y + s.set.boxes[0].h / 2 : 0);
      // the shadow map covers this scene and no more, so its shadows are as sharp as they can be
      const reach = Math.max(Math.min(w, h * 1.8), h) / 2 + 1;
      key.position.copy(LAMP).multiplyScalar(reach * 3);
      const lamp = key.shadow.camera;
      if (lamp.right !== reach) {
        Object.assign(lamp, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.5, far: reach * 6 });
        lamp.updateProjectionMatrix();
      }
      renderer.render(this.scene, this.camera);
    }
    this.write();
  }

  /** Products arriving on their bar push it; products under the arch get read. */
  private land() {
    const name = this.active?.name;
    this.world.bodies.forEach((b, i) => {
      if (name === "bars" || name === "queue") {
        if (b.state !== "flying" && b.home.scale > 0 && !this.landed.has(i)) {
          this.landed.add(i);
          this.pieces[name].knock(i, Math.min(1.2, Math.abs(b.v.y) * 0.1));
        }
      } else if (name === "belt") {
        const under = underArch(b);
        if (under && !this.landed.has(i)) {
          this.landed.add(i);
          b.squashV += 3.4 * b.solid.soft;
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
    }
  }

  // ------------------------------------------------------------------ hands
  /** The line from the eye through a point of the window, in the active set's own frame. */
  private castTo(x: number, y: number) {
    if (this.active) this.see(this.active);
    this.ndc.set((x / this.size.w) * 2 - 1, 1 - (y / this.size.h) * 2);
    this.ray.setFromCamera(this.ndc, this.camera);
    const { origin, direction } = this.ray.ray;
    const back = this.level.copy(this.stand.quaternion).invert();
    origin.applyQuaternion(back);
    direction.applyQuaternion(back).normalize();
    return this.ray.ray;
  }
  private onPlane(x: number, y: number, z: number, out = new Vector3()) {
    const { origin, direction } = this.castTo(x, y);
    return out.copy(origin).addScaledVector(direction, (z - origin.z) / direction.z);
  }
  private forStage = (e: Event) => !(e.target instanceof Element && e.target.closest(NOT_STAGE));

  private move(e: PointerEvent) {
    Object.assign(this.pointer, { x: e.clientX, y: e.clientY, moved: true, over: this.forStage(e), fine: e.pointerType !== "touch" });
    const g = this.grab;
    if (g && g.id === e.pointerId) {
      if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > 8) g.moved = true;
      if (g.moved) this.onPlane(e.clientX, e.clientY, g.depth, g.body.held ?? (g.body.held = new Vector3())).add(g.offset);
    }
    this.wake();
  }
  private down(e: PointerEvent) {
    if (e.button !== 0 || this.paused || !this.active || !this.forStage(e)) return;
    const { origin, direction } = this.castTo(e.clientX, e.clientY);
    const hit = this.world.pick(origin, direction);
    if (!hit) return;
    // taken off the shelf: it comes out in front of the boards, so it can be carried up and down
    const { boxes } = this.active.set;
    const depth = Math.max(hit.body.p.z, Math.max(...boxes.filter((b) => !b.bare).map((b) => (b.h < 1 ? b.z + b.d / 2 : 0)), 0) + 0.8);
    this.grab = {
      id: e.pointerId, index: hit.index, body: hit.body, depth, x: e.clientX, y: e.clientY, at: performance.now(), moved: false,
      offset: hit.body.p.clone().setZ(depth).sub(this.onPlane(e.clientX, e.clientY, hit.point.z).setZ(depth)),
    };
    // the finger is felt at once: the answer must not wait for the finger to lift
    hit.body.pokeFrom(hit.point, direction.clone().setY(direction.y * 0.3), 0.22);
    this.say(hit.index);
    this.events.touched();
    this.wake();
  }
  private up(e: PointerEvent, cancelled = false) {
    const g = this.grab;
    if (!g || g.id !== e.pointerId) return;
    this.grab = null;
    const { body } = g;
    if (g.moved && !cancelled) {
      this.world.release(body);
      const { p, v, solid, scale } = body;
      // let go gently over a board: it is put down there. Thrown: it flies
      const under = this.world.boxes.filter((b) => b.y + b.h / 2 < p.y && p.y - b.y < 4 && Math.abs(p.x - b.x) < b.w / 2 && !(b.bare && b.h > 2)).sort((a, b) => b.y + b.h / 2 - a.y - a.h / 2)[0];
      if (v.length() < 5 && under && this.world.mood.stands) {
        const back = Math.min(under.z + under.d / 2 - (solid.d / 2) * scale, Math.max(under.z - under.d / 2 + (solid.d / 2) * scale, body.home.z));
        this.world.launch(body, { hop: 0.05, to: new Vector3(p.x, under.y + under.h / 2 + (solid.h / 2) * scale, back) });
      }
    } else if (!cancelled) {
      body.v.y += 4.2; // a tap makes it hop
      body.wake();
    }
    this.wake();
  }
  /** What the pointer does to the world this frame: nudge, hover, cursor. */
  private feel(dt: number) {
    const { pointer, world, active } = this;
    if (!pointer.fine || !active) return;
    const [vx, vy] = pointer.moved ? [(pointer.x - pointer.px) / PX / dt, (pointer.py - pointer.y) / PX / dt] : [0, 0];
    [pointer.px, pointer.py, pointer.moved] = [pointer.x, pointer.y, false];
    // every frame, not only when the pointer moves: things move under a resting hand, and the cursor must tell the truth
    const { origin, direction } = this.castTo(pointer.x, pointer.y);
    const hit = pointer.over && !this.grab ? world.pick(origin, direction) : null;
    const index = hit?.index ?? -1;
    if (index !== this.hovered && hit && hit.body.state !== "flying") {
      // the hand brushes past: a slow one makes it rock, a quick one can knock it over
      const speed = Math.hypot(vx, vy);
      if (speed > 2) hit.body.pokeFrom(hit.point, new Vector3(vx, vy * 0.2, -0.25 * speed).normalize(), Math.min(0.34, speed * 0.008));
    }
    this.hovered = index;
    const cursor = this.grab ? "grabbing" : index >= 0 ? "grab" : "";
    if (document.documentElement.style.cursor !== cursor) document.documentElement.style.cursor = cursor;
  }

  // ------------------------------------------------------------------ words on the scene (all of them are also in the page's own text)
  private say(index: number) {
    this.poked = { index, until: performance.now() + 3200 };
  }
  private readonly point = new Vector3();
  private tag(id: string, kind: string, text: string, note: string, x: number, y: number, z: number, side: "top" | "face") {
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
    this.point.set(x, y, z).applyQuaternion(this.stand.quaternion).project(this.camera);
    const wide = this.widths.get(id) ?? 0;
    const px = Math.min(this.size.w - wide / 2 - 8, Math.max(wide / 2 + 8, (this.point.x * 0.5 + 0.5) * this.size.w)); // never off the screen
    const py = (0.5 - this.point.y * 0.5) * this.size.h;
    el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, ${side === "top" ? -100 : -50}%)`;
    el.dataset.seen = "1";
  }
  private write() {
    this.tags.forEach((t) => (t.dataset.seen = ""));
    const s = this.active;
    const { bodies } = this.world;
    const top = (i: number) => bodies[i]!.p.y + (SIZES[i]!.h / 2) * bodies[i]!.scale + 0.1;
    if (s?.name === "bars" && this.data.rates && s.age > 1.5) {
      bodies.forEach((b, i) => {
        const rate = `${Math.round(this.data.rates![i]! * 100)}%`;
        if (i < 6) return this.tag(`rate-${i}`, "rate", rate, "", b.p.x, top(i), b.p.z, "top");
        const at = priceEdge(s.slot, this.data.rates, i);
        this.tag(`rate-${i}`, "rate", rate, "", at.x, at.y, at.z, "face");
      });
    }
    if (s?.name === "layers" && s.age > 1.2) {
      this.data.layerNames.forEach((name, i) => this.tag(`layer-${i}`, "layer", name, "", ...this.pieces.layers.edge(i), "face"));
    }
    if (s?.name === "belt" && this.read && performance.now() < this.read.until) {
      this.tag("read", "read", `✓ ${this.read.name}`, "", 0, s.slot.h * 0.3, 0, "top");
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
