/**
 * Fit a label into `maxPx`, cutting at the end with "…", so its start (the part that identifies it)
 * always shows (V-02: SHAP feature names lost their first characters at the chart's left edge).
 * `measure` returns a string's rendered width in px; charts pass `measureText` in the tick's own font.
 */
export function fitLabel(text: string, maxPx: number, measure: (s: string) => number): string {
  if (text === "" || measure(text) <= maxPx) return text;
  let lo = 0;
  let hi = text.length - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (measure(`${text.slice(0, mid)}…`) <= maxPx) lo = mid;
    else hi = mid - 1;
  }
  return `${text.slice(0, lo)}…`;
}

let ctx: CanvasRenderingContext2D | null | undefined;

/** Width of `s` in the page's body font at `px` size, measured on an offscreen canvas. */
export function measureText(s: string, px = 12): number {
  if (typeof document === "undefined") return s.length * px * 0.62;
  if (ctx === undefined) ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return s.length * px * 0.62;
  ctx.font = `${px}px ${getComputedStyle(document.body).fontFamily}`;
  return ctx.measureText(s).width;
}
