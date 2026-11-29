import { STOPS } from "./stops";

/** Which stop is active, which have been explored, and whether motion is paused. */
export interface StageState {
  active: number;
  explored: number[];
  paused: boolean;
}

export type StageAction = { type: "go"; index: number } | { type: "reset" } | { type: "pause"; paused: boolean };

export function initialStageState(paused: boolean): StageState {
  return { active: 0, explored: [0], paused };
}

export function stageReducer(s: StageState, a: StageAction): StageState {
  switch (a.type) {
    case "go": {
      if (!Number.isInteger(a.index) || a.index < 0 || a.index >= STOPS.length) return s;
      const explored = s.explored.includes(a.index) ? s.explored : [...s.explored, a.index].sort((x, y) => x - y);
      return { ...s, active: a.index, explored };
    }
    case "reset":
      return { ...initialStageState(s.paused) };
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
