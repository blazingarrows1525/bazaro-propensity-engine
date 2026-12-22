import { afterEach, describe, expect, it, vi } from "vitest";
import { CONTEXT, drawsInSoftware, fit, webglAvailable } from "./fit";

const lose = vi.fn();
/** Every set of options a canvas was asked for, in order. */
let asked: (WebGLContextAttributes | undefined)[] = [];
const GPU = "ANGLE (Intel, Intel(R) UHD Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)";
const SWIFTSHADER = "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)";
const [RENDERER, UNMASKED] = [0x1f01, 0x9246];
/** Extensions asked for, by name. */
let extensions: string[] = [];
/** A context whose RENDERER is masked the way Chrome masks it, unless `plain` (Firefox gives the name itself). */
const context = (renderer: string, plain = false) => ({
  RENDERER,
  getParameter: (p: number) => (p === RENDERER ? (plain ? renderer : "WebKit WebGL") : p === UNMASKED ? renderer : null),
  getExtension: (name: string) => {
    extensions.push(name);
    return name === "WEBGL_lose_context" ? { loseContext: lose } : name === "WEBGL_debug_renderer_info" ? { UNMASKED_RENDERER_WEBGL: UNMASKED } : null;
  },
});
type Browser = { webgl?: boolean; slow?: boolean; renderer?: string; plain?: boolean };
/** A canvas that gives a WebGL context, or none; `slow` is a browser that admits it only draws in software. */
const canvas = ({ webgl = true, slow = false, renderer = GPU, plain = false }: Browser = {}) =>
  ({
    getContext: (_: string, o?: WebGLContextAttributes) => {
      asked.push(o);
      return webgl && !(slow && o?.failIfMajorPerformanceCaveat) ? context(renderer, plain) : null;
    },
  }) as unknown as HTMLCanvasElement;
/** Sets up the browser and gives the canvas the scene would draw on. */
function browser({ saveData = false, ...gl }: Browser & { saveData?: boolean } = {}) {
  const real = document.createElement.bind(document);
  vi.spyOn(document, "createElement").mockImplementation(((tag: string) => (tag === "canvas" ? canvas(gl) : real(tag))) as typeof document.createElement);
  vi.stubGlobal("navigator", { connection: { saveData } });
  return canvas(gl);
}
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  lose.mockClear();
  asked = [];
  extensions = [];
});

describe("who gets the live 3D scene", () => {
  it("on a device with a graphics chip opens the scene's own context, and no other", () => {
    const own = browser();
    expect(typeof fit(own, false)).toBe("object");
    expect(document.createElement).not.toHaveBeenCalled();
    expect(asked).toEqual([{ ...CONTEXT, failIfMajorPerformanceCaveat: true }]);
    expect(lose).not.toHaveBeenCalled();
  });

  it("waits for the visitor who wants less motion, saves data, or has no graphics chip", () => {
    expect(fit(browser(), true)).toBe("ask");
    vi.restoreAllMocks();
    expect(fit(browser({ saveData: true }), false)).toBe("ask");
    vi.restoreAllMocks();
    expect(fit(browser({ slow: true }), false)).toBe("ask");
  });

  it("waits too for a browser that draws in software yet passes the performance check, and gives its context back", () => {
    // headless Chromium, virtual machines, remote desktops: SwiftShader is the only renderer, so nothing flags it
    const own = browser({ renderer: SWIFTSHADER });
    expect(fit(own, false)).toBe("ask");
    expect(lose).toHaveBeenCalledTimes(1);
    expect(document.createElement).not.toHaveBeenCalled();
  });

  it("reads the renderer's name without the debug extension where the browser gives it plainly", () => {
    expect(drawsInSoftware(context("llvmpipe (LLVM 15.0.7, 256 bits)", true) as unknown as WebGL2RenderingContext)).toBe(true);
    expect(drawsInSoftware(context(GPU, true) as unknown as WebGL2RenderingContext)).toBe(false);
    expect(extensions).toEqual([]);
    expect(drawsInSoftware(context(SWIFTSHADER) as unknown as WebGL2RenderingContext)).toBe(true);
    expect(drawsInSoftware(context(GPU) as unknown as WebGL2RenderingContext)).toBe(false);
  });

  it("once asked, opens a context even for software drawing", () => {
    const own = browser({ slow: true });
    expect(typeof fit(own, true, true)).toBe("object");
    expect(asked).toEqual([CONTEXT]);
  });

  it("never starts without WebGL, asked or not", () => {
    expect(fit(browser({ webgl: false }), false)).toBe("no");
    expect(fit(browser({ webgl: false }), true)).toBe("no");
    expect(fit(browser({ webgl: false }), false, true)).toBe("no");
  });

  it("gives back every context it opens only to find out (BUG-07)", () => {
    browser();
    expect(webglAvailable()).toBe(true);
    expect(lose).toHaveBeenCalledTimes(1);
    fit(browser({ slow: true }), false);
    expect(lose).toHaveBeenCalledTimes(2);
  });
});
