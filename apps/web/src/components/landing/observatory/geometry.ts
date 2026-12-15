/**
 * Pure geometry for the Signal Observatory (docs/frontend/visual-upgrade/3D_SCENE_STORYBOARD.md).
 * Scene units; the plinth top is at y = TOP. Nothing here comes from the data export: the marks
 * are an illustrative ranking from a fixed seed.
 */
export type Vec3 = readonly [number, number, number];

const DEG = Math.PI / 180;

export const TOP = 0.26;
export const ARCH_CENTER: Vec3 = [0, TOP, -0.38];
export const ARCH_R = 1.62;
export const RING_Y = 1.22;

/** Target A scale: left foot (low scores) to just short of the apex (high scores). */
export const A_RANGE = [Math.PI, 92 * DEG] as const;
/** Target B scale: just short of the apex (high scores) to the right foot (low scores). */
export const B_RANGE = [88 * DEG, 0] as const;

export const CUT_HIGH = TOP + ARCH_R * Math.sin(82 * DEG);
/** Below the lowest mark: at 100% every mark is above the plane, so every one is contacted. */
export const CUT_LOW = TOP + ARCH_R * Math.sin(2.5 * DEG);

/** The planner's own default: the top 10% of test offers. */
export const SHARE_DEFAULT = 10;
/**
 * Where the illustrative plane sits (0 = top, 1 = low) for a share of offers in percent. Deeper shares
 * sit lower; the curve only spreads the small shares out enough to see. It is a drawing, not a scale.
 */
export function cutFromShare(share: number): number {
  return Math.pow(Math.min(100, Math.max(1, share)) / 100, 0.85);
}
export const CUT_DEFAULT = cutFromShare(SHARE_DEFAULT);

/** How far each part travels when the instrument is opened: along its axis, the two scales sideways. */
export const OPEN = { ring: 0.46, scaleX: 0.4, cut: 0.74 } as const;

export function archPoint(angle: number, r: number = ARCH_R): [number, number, number] {
  return [ARCH_CENTER[0] + Math.cos(angle) * r, ARCH_CENTER[1] + Math.sin(angle) * r, ARCH_CENTER[2]];
}

const MIN_GAP = 0.03;
const U_MAX = 0.97;

/**
 * Illustrative ranked marks along one scale: `count` angles from a seeded generator, denser at
 * the low end (`range[0]`), at least MIN_GAP apart in scale position.
 */
export function markAngles(seed: number, count: number, range: readonly [number, number]): number[] {
  let s = Math.max(1, Math.floor(Math.abs(seed))) % 2147483647 || 1;
  const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const u = Array.from({ length: count }, () => 0.05 + 0.9 * Math.pow(rand(), 1.6)).sort((x, y) => x - y);
  for (let i = 1; i < u.length; i++) u[i] = Math.max(u[i]!, u[i - 1]! + MIN_GAP);
  for (let i = u.length - 1; i >= 0; i--) u[i] = Math.min(u[i]!, U_MAX - (u.length - 1 - i) * MIN_GAP);
  return u.map((x) => range[0] + (range[1] - range[0]) * x);
}

/** Height of the cut-off plane for a slider position u in [0, 1] (0 = top of each ranking only). */
export function cutHeight(u: number): number {
  const v = Number.isNaN(u) ? CUT_DEFAULT : Math.min(1, Math.max(0, u));
  return CUT_HIGH - v * (CUT_HIGH - CUT_LOW);
}

export type CutDescription = "Top of each ranking only" | "Middle of each ranking" | "Deep into each ranking";

export function describeCut(u: number): CutDescription {
  if (u < 0.34) return "Top of each ranking only";
  if (u < 0.67) return "Middle of each ranking";
  return "Deep into each ranking";
}
