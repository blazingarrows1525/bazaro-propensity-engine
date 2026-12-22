import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FORMATIONS, NARROW } from "./formations";
import { HeaderSlot, StageSlot } from "./slot";
import { StageProvider } from "./stage-provider";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
const started = vi.fn();
vi.mock("./stage", () => ({
  prepare: async () => ({}),
  Stage: class {
    constructor(...args: unknown[]) {
      started();
      (args[4] as { ready: () => void }).ready();
    }
    setShare() {}
    setLayer() {}
    poke() {}
    refresh() {}
    setPaused() {}
    dispose() {}
  },
}));
let able: "yes" | "ask" | "no" = "yes";
/** what fit() decides; "yes" gives the scene its drawing context, and so does "ask" once the visitor asked */
vi.mock("./fit", () => ({
  fit: (_canvas: unknown, _calm: boolean, asked?: boolean) => (able === "yes" || (asked && able === "ask") ? { getExtension: () => null } : able),
  drawsInSoftware: () => false,
}));

/** `calm`: the visitor wants less motion. `wide`: a wide window with a mouse. */
const device = ({ calm = false, wide = true } = {}) =>
  vi.stubGlobal("matchMedia", (media: string) => ({ media, matches: media.includes("reduced-motion") ? calm : media.includes("min-width") ? wide : !wide, addEventListener() {}, removeEventListener() {} }));
let idle: (() => void) | undefined;
beforeEach(() => {
  idle = undefined;
  started.mockClear();
  able = "yes";
  vi.stubGlobal("requestIdleCallback", (cb: () => void) => ((idle = cb), 1));
  vi.stubGlobal("cancelIdleCallback", () => {});
  Object.defineProperty(document, "fonts", { configurable: true, value: { load: async () => [] } });
  // jsdom loads no pictures
  Object.defineProperty(HTMLImageElement.prototype, "decode", { configurable: true, writable: true, value: vi.fn(async () => {}) });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const data = { rates: null, tenths: null, layerNames: [] };
const open = (wideOnly = false) =>
  render(
    <StageProvider data={data} wideOnly={wideOnly}>
      <h1>Headline</h1>
      <StageSlot name="haul" alt="Twelve groceries" eager />
    </StageProvider>,
  );
const settle = async () => {
  await act(async () => {
    idle?.();
    await new Promise((r) => setTimeout(r, 30));
  });
};

describe("the live scene", () => {
  it("asks for nothing until the browser is idle: the page and its still come first", async () => {
    device();
    const { container } = open();
    expect(screen.getByRole("heading", { name: "Headline" })).toBeInTheDocument();
    expect(container.querySelector('img[src="/stage/haul.webp"]')).toHaveAttribute("fetchpriority", "high");
    expect(started).not.toHaveBeenCalled();
    await settle();
    expect(started).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Pause motion" })).toBeInTheDocument();
  });

  it("fetches the picture of the empty shelf before the groceries come", async () => {
    device();
    const asked: string[] = [];
    vi.mocked(HTMLImageElement.prototype.decode).mockImplementation(async function (this: HTMLImageElement) {
      asked.push(new URL(this.src).pathname);
    });
    open();
    expect(asked).toEqual([]);
    await settle();
    expect(asked).toEqual(["/stage/haul-set.webp"]);
    cleanup();
    device({ wide: false });
    open();
    await settle();
    expect(asked).toEqual(["/stage/haul-set.webp", "/stage/haul-narrow-set.webp"]);
  });

  it("starts even if that picture cannot be loaded", async () => {
    device();
    vi.mocked(HTMLImageElement.prototype.decode).mockRejectedValue(new Error("not found"));
    open();
    await settle();
    expect(screen.getByRole("button", { name: "Pause motion" })).toBeInTheDocument();
  });

  it("can be paused and played again", async () => {
    device();
    open();
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "Pause motion" }));
    fireEvent.click(screen.getByRole("button", { name: "Play motion" }));
    expect(screen.getByRole("button", { name: "Pause motion" })).toBeInTheDocument();
  });

  it("starts only on request for someone who wants less motion", async () => {
    device({ calm: true });
    able = "ask";
    open();
    await settle();
    expect(started).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Play 3D scene" }));
    await settle();
    expect(started).toHaveBeenCalledTimes(1);
  });

  it("stays a picture without WebGL, and offers no button that cannot work", async () => {
    device();
    able = "no";
    open();
    await settle();
    expect(started).not.toHaveBeenCalled();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("in the workspace runs beside a mouse on a wide window, and nowhere else", async () => {
    for (const d of [{ wide: false }, { calm: true }]) {
      device(d);
      open(true);
      await settle();
      expect(started).not.toHaveBeenCalled();
      expect(screen.queryByRole("button")).toBeNull();
      cleanup();
    }
    device();
    open(true);
    await settle();
    expect(started).toHaveBeenCalledTimes(1);
  });
});

describe("still pictures", () => {
  const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${dir}/${f.name}`) : /(?<!test)\.tsx$/.test(f.name) ? [`${dir}/${f.name}`] : []));

  it("there is a photograph and an empty set for every scene, on wide and on narrow windows", () => {
    for (const name of FORMATIONS.filter((f) => f !== "trio")) {
      const { container, unmount } = render(<StageSlot name={name} alt="" />);
      const used = [...container.innerHTML.matchAll(/\/stage\/[\w-]+\.webp/g)].map(([url]) => url);
      expect(used, name).toHaveLength((name === "stands" ? 2 : 1) * (NARROW[name] ? 4 : 2));
      for (const url of used) expect(existsSync(`public${url}`), url).toBe(true);
      unmount();
    }
  });

  it("and one for the three groceries of every page header", () => {
    const casts = new Set(["milk-cheese-bread", "cereal-juice-ice-cream-ghosts"]); // PageHeader's own
    for (const f of [...files("src/app"), ...files("src/views")]) {
      for (const [, list] of readFileSync(f, "utf8").matchAll(/cast=\{\[([^\]]+)\]\}/g)) casts.add([...list!.matchAll(/"([\w-]+)"/g)].map((m) => m[1]).join("-"));
    }
    expect(casts.size).toBeGreaterThanOrEqual(10);
    for (const c of casts) expect(existsSync(`public/stage/trio-${c}.webp`), c).toBe(true);
    const { container } = render(<HeaderSlot cast={["cereal", "juice", "ice-cream"]} ghosts />);
    expect(container.querySelector("img")).toHaveAttribute("src", "/stage/trio-cereal-juice-ice-cream-ghosts.webp");
    expect(existsSync("public/stage/trio-set.webp")).toBe(true);
  });
});
