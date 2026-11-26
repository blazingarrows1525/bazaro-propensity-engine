import { COLORS } from "./tokens";

/**
 * Motion values for the landing scene (docs/frontend/visual-upgrade/ART_DIRECTION.md). Durations
 * in seconds unless the name says ms; rates are per second. `buttonMs` mirrors --motion-fast in
 * globals.css (checked by motion.test.ts).
 */
export const MOTION = {
  cameraMoveS: 1.5,
  introS: 2.2,
  introDistance: 1.22,
  swayRad: 0.07,
  swayRate: 0.22,
  ringTurn: 0.12,
  signalRate: 0.085,
  emphasisRate: 3.2,
  cutSweep: 0.2,
  cutSweepRate: 0.6,
  buttonMs: 150,
  yawLimit: 0.7,
  pitchMin: -0.22,
  pitchMax: 0.28,
} as const;

/** Scene colours: brand tokens plus the ceramic neutrals used only inside the 3D scene. */
export const SCENE_COLORS = {
  ink: COLORS.ink,
  targetA: COLORS.targetA,
  targetB: COLORS.targetB,
  gold: COLORS.gold,
  ceramic: "#f2eee6",
  stone: "#d9d3c7",
  sand: "#e6dac4",
  clay: "#cbbca3",
  grey: "#b9bcc2",
} as const;
