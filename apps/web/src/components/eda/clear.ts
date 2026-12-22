/** A label by its middle and its size, in pixels. */
export type Label = { x: number; y: number; w: number; h: number };

/** Which labels can be shown without one sitting on another. Earlier ones go first. */
export function clear(labels: readonly Label[]): boolean[] {
  const shown: Label[] = [];
  return labels.map((a) => {
    const free = shown.every((b) => Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2);
    if (free) shown.push(a);
    return free;
  });
}
