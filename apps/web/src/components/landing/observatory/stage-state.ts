import { STOPS } from "./stops";

/**
 * Which stop is active, which have been visited, whether motion is paused, whether the hero still shows
 * the whole instrument (`home`, before the first chapter is reached) and whether it is taken apart (`open`).
 */
export interface StageState {
  active: number;
  explored: number[];
  paused: boolean;
  home: boolean;
  open: boolean;
  /** counts Resets: one pressed on the first view still has to undo a drag */
  resets: number;
}

export type StageAction = { type: "go"; index: number } | { type: "home" } | { type: "open"; open: boolean } | { type: "reset" } | { type: "pause"; paused: boolean };

export function initialStageState(paused: boolean): StageState {
  return { active: 0, explored: [0], paused, home: true, open: false, resets: 0 };
}

export function stageReducer(s: StageState, a: StageAction): StageState {
  switch (a.type) {
    case "go": {
      if (!Number.isInteger(a.index) || a.index < 0 || a.index >= STOPS.length) return s;
      const explored = s.explored.includes(a.index) ? s.explored : [...s.explored, a.index].sort((x, y) => x - y);
      // reaching a stop puts the instrument back together, so the part being read is seen in place
      return { ...s, active: a.index, explored, home: false, open: false };
    }
    case "home":
      return s.home && s.active === 0 ? s : { ...s, active: 0, home: true };
    case "open":
      return s.open === a.open ? s : { ...s, open: a.open };
    case "reset":
      return { ...initialStageState(s.paused), resets: s.resets + 1 };
    case "pause":
      return s.paused === a.paused ? s : { ...s, paused: a.paused };
  }
}

export const PAUSE_KEY = "bazaro-hero-paused";

/** The visitor's pause choice for this session. Blocked storage (private mode) means "playing". */
export function readPausePreference(): boolean {
  try {
    return window.sessionStorage.getItem(PAUSE_KEY) === "1";
  } catch {
    return false;
  }
}

export function writePausePreference(paused: boolean): void {
  try {
    window.sessionStorage.setItem(PAUSE_KEY, paused ? "1" : "0");
  } catch {
    /* storage unavailable: the choice lasts until reload */
  }
}
