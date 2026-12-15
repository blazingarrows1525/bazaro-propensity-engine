import { ARCH_CENTER, ARCH_R, CUT_DEFAULT, OPEN, RING_Y, TOP, archPoint, cutHeight, type Vec3 } from "./geometry";

/**
 * The five stops of the Signal Observatory: words (always HTML), camera views and anchor points.
 * Each view frames one part completely (docs/frontend/experience-upgrade/ART_DIRECTION_V2.md). No data values: the only
 * numbers are the outcome windows, which are part of the target definitions.
 */
export type StopId = "observe" | "validate" | "understand" | "estimate" | "decide";

export interface View {
  position: Vec3;
  target: Vec3;
  /** stage width over height this view was framed for; on a narrower stage the camera steps back */
  fit?: number;
}

export interface Stop {
  id: StopId;
  label: string;
  /** the part of the instrument, named when it is opened */
  part: string;
  heading: string;
  body: string;
  camera: View;
  anchor: Vec3;
  /** how far the anchor moves when the instrument is opened */
  lift: Vec3;
}

/** The hero's first view: the whole instrument. */
export const HOME_VIEW: View = { position: [2.0, 2.75, 5.45], target: [0, 0.96, -0.2], fit: 1.22 };
/** The opened instrument, every part and its name in frame. */
export const OPEN_VIEW: View = { position: [1.5, 3.7, 7.5], target: [0, 1.28, -0.2], fit: 1.22 };

export const STOPS: readonly Stop[] = [
  {
    id: "observe",
    label: "Observe",
    part: "Basket and products",
    heading: "It starts with baskets.",
    body: "Each form stands for a product signal from real shopping trips: what was bought, when, and how often.",
    camera: { position: [1.65, 1.5, 3.5], target: [0, 0.66, 0] },
    anchor: [0.56, TOP + 0.42, 0.3],
    lift: [0, 0, 0],
  },
  {
    id: "validate",
    label: "Validate",
    part: "Glass validation ring",
    heading: "Checked before it counts.",
    body: "Signals pass a validation ring first. Schema, time-order and leakage checks run before any feature is built.",
    camera: { position: [0.6, 3.55, 2.75], target: [0, RING_Y - 0.2, -0.02] },
    anchor: [0.6, RING_Y + 0.02, 0.1],
    lift: [0, OPEN.ring, 0],
  },
  {
    id: "understand",
    label: "Understand",
    part: "Signal paths",
    heading: "Every path can be explained.",
    body: "Each signal path keeps its history marks, so a score can show which recent behaviour moved it up or down.",
    camera: { position: [-3.9, 1.8, 3.1], target: [-0.12, 1.2, -0.2] },
    anchor: [-0.42, 1.56, -0.28],
    lift: [-0.12, OPEN.ring * 0.6, 0],
  },
  {
    id: "estimate",
    label: "Estimate",
    part: "Two separate scales",
    heading: "Two calibrated scales, kept apart.",
    body: "Target A (blue, solid) and Target B (plum, dashed) each get their own scale. Ticks count the outcome window: 30 days and 90 days. They never join.",
    // aimed left of the middle, so the blue scale clears the soft left edge of the stage
    camera: { position: [-0.66, 1.05, 5.7], target: [-0.31, 1.08, -0.38], fit: 1.47 },
    anchor: archPoint((146 * Math.PI) / 180, ARCH_R + 0.1),
    lift: [-OPEN.scaleX, 0, 0],
  },
  {
    id: "decide",
    label: "Decide",
    part: "Gold cut-off",
    heading: "Rank first, then choose how far down to go.",
    body: "The gold plane is a cut-off you choose. Marks above it are the ones you would contact.",
    camera: { position: [4.4, 3.6, 3.5], target: [0.05, 1.24, -0.38] },
    anchor: [1.2, cutHeight(CUT_DEFAULT), ARCH_CENTER[2] + 0.52],
    lift: [0, OPEN.cut, 0],
  },
];

export const DECIDE = 4;
export const ESTIMATE = 3;

export const ILLUSTRATIVE_NOTE = "Illustrative geometry · no data values";
