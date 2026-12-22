/** Whether this device should run the live 3D scene. */

/** The drawing context three.js opens for the scene, so the one opened here is one it accepts. */
export const CONTEXT: WebGLContextAttributes = { alpha: true, depth: true, stencil: false, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: "default" };

/** Renderers that draw on the processor: there the scene would crawl along at a few frames a second. */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render|gdi generic/i;

/**
 * Whether this context draws in software. Chrome and Safari hide the renderer's name behind a debug extension;
 * Firefox gives it plainly and warns about the extension, so the extension is asked for only when the name is hidden.
 */
export function drawsInSoftware(gl: WebGL2RenderingContext) {
  let name = String(gl.getParameter(gl.RENDERER));
  if (/^webkit webgl$/i.test(name)) {
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    if (info) name = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  }
  return SOFTWARE.test(name);
}

/** Browsers allow only a few live drawing contexts, so the one made to find out is given back at once. */
export function webglAvailable(options?: WebGLContextAttributes) {
  try {
    const gl = document.createElement("canvas").getContext("webgl2", options);
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

/**
 * Opens the scene's drawing context on `canvas` when the scene should start by itself: no wish for less motion,
 * no data being saved, and a real graphics chip. Otherwise "ask" (a picture first, the scene on request) or "no"
 * (no 3D at all). `asked`: the visitor pressed Play 3D scene, so only WebGL itself is needed.
 * The devices that run the scene open no context just to find out. A browser whose only renderer is software
 * (headless Chromium, many virtual machines) passes the performance check, so the renderer's name is read too.
 */
export function fit(canvas: HTMLCanvasElement, calm: boolean, asked = false): WebGL2RenderingContext | "ask" | "no" {
  const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  if (asked || (!calm && !saving)) {
    let gl: WebGL2RenderingContext | null = null;
    try {
      gl = canvas.getContext("webgl2", asked ? CONTEXT : { ...CONTEXT, failIfMajorPerformanceCaveat: true });
    } catch {
      // as good as no context
    }
    if (gl && (asked || !drawsInSoftware(gl))) return gl;
    if (gl) {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      return "ask";
    }
    if (asked) return "no";
  }
  return webglAvailable() ? "ask" : "no";
}
