import { ARCH_CENTER, ARCH_R, CUT_DEFAULT, RING_Y, TOP, archPoint, cutHeight, type Vec3 } from "./geometry";

/**
 * The five stops of the Signal Observatory: words (always HTML), camera views and anchor points.
 * Copy fixed by docs/frontend/visual-upgrade/3D_SCENE_STORYBOARD.md. No data values: the only
 * numbers are the outcome windows, which are part of the target definitions.
 */
export type StopId = "observe" | "validate" | "understand" | "estimate" | "decide";

export interface Stop {
  id: StopId;
  label: string;
  heading: string;
  body: string;
  camera: { position: Vec3; target: Vec3 };
  anchor: Vec3;
}

export const STOPS: readonly Stop[] = [
  {
    id: "observe",
    label: "Observe",
    heading: "It starts with baskets.",
    body: "Each form stands for a product signal from real shopping trips: what was bought, when, and how often.",
    camera: { position: [2.95, 1.85, 5.85], target: [0, 0.82, -0.2] },
    anchor: [0.5, TOP + 0.34, 0.42],
  },
  {
    id: "validate",
    label: "Validate",
    heading: "Checked before it counts.",
    body: "Signals pass a validation ring first. Schema, time-order and leakage checks run before any feature is built.",
    camera: { position: [1.85, 2.75, 3.05], target: [0, RING_Y - 0.05, 0] },
    anchor: [0.52, RING_Y + 0.02, 0.14],
  },
  {
    id: "understand",
    label: "Understand",
    heading: "Every path can be explained.",
    body: "Each signal path keeps its history marks, so a score can show which recent behaviour moved it up or down.",
    camera: { position: [-2.9, 1.6, 2.75], target: [0, 1.2, -0.15] },
    anchor: [-0.28, 1.55, -0.25],
  },
  {
    id: "estimate",
    label: "Estimate",
    heading: "Two calibrated scales, kept apart.",
    body: "Target A (blue, solid) and Target B (plum, dashed) each get their own scale. Ticks count the outcome window: 30 days and 90 days. They never join.",
    camera: { position: [0.35, 1.3, 4.85], target: [0, 1.12, -0.38] },
    anchor: archPoint((150 * Math.PI) / 180, ARCH_R + 0.14),
  },
  {
    id: "decide",
    label: "Decide",
    heading: "Rank first, then choose how far down to go.",
    body: "The gold plane is a cut-off you choose. Marks above it are the ones you would contact.",
    camera: { position: [2.35, 2.95, 3.6], target: [0, 1.45, -0.38] },
    anchor: [1.18, cutHeight(CUT_DEFAULT), ARCH_CENTER[2] + 0.5],
  },
];

export const DECIDE = 4;
export const ESTIMATE = 3;

export const CAVEAT = "Propensity is not uplift: this ranks who is likely to act, it does not show that a coupon causes it.";
export const ILLUSTRATIVE_NOTE = "Illustrative geometry · no data values";
