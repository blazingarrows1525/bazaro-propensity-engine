/**
 * WCAG 2.2 contrast (https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio), used by the visual probe to
 * measure text over the 3D scene from rendered pixels, where axe cannot see.
 */
export type RGB = readonly [number, number, number];

const linear = (c: number) => {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

/** Relative luminance of an sRGB colour: 0 for black, 1 for white. */
export function luminance([r, g, b]: RGB): number {
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

/** (L1 + 0.05) / (L2 + 0.05), where L1 is the lighter of the two: from 1 to 21. */
export function contrastRatio(a: RGB, b: RGB): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/**
 * The lowest contrast between the text colour and any pixel of an RGBA capture of what lies behind
 * it. Text with `alpha` < 1 is blended over each pixel first, as the browser draws it.
 */
export function worstContrast(text: RGB, background: Uint8ClampedArray, alpha = 1): number {
  if (background.length < 4) throw new Error("no background pixels to measure");
  let worst = Infinity;
  for (let i = 0; i + 3 < background.length; i += 4) {
    const r = background[i] ?? 0;
    const g = background[i + 1] ?? 0;
    const b = background[i + 2] ?? 0;
    const seen: RGB = alpha >= 1 ? text : [alpha * text[0] + (1 - alpha) * r, alpha * text[1] + (1 - alpha) * g, alpha * text[2] + (1 - alpha) * b];
    const ratio = contrastRatio(seen, [r, g, b]);
    if (ratio < worst) worst = ratio;
  }
  return worst;
}
