import { COLORS } from "./tokens";

/**
 * Motion values for the landing scene (docs/frontend/visual-upgrade/ART_DIRECTION.md). Durations
 * in seconds unless the name says ms; rates are per second. `buttonMs` mirrors --motion-fast in
 * globals.css (checked by motion.test.ts).
 */
export const MOTION = {
  cameraMoveS: 1.4,
  /** taking the instrument apart or putting it back */
  openRate: 3.4,
  /** the scene never draws more often than this, whatever the display can do */
  maxFps: 60,
  introS: 2.2,
  introDistance: 1.22,
  swayRad: 0.07,
  swayRate: 0.22,
  ringTurn: 0.12,
  signalRate: 0.085,
  emphasisRate: 3.2,
  cutRate: 7,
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
  ceramic: "#f6f2ea",
  stone: "#e3dccf",
  sand: "#e3cfa9",
  clay: "#c2a987",
  grey: "#b9bcc2",
} as const;
