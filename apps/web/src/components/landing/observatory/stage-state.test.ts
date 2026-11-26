import { afterEach, describe, expect, it, vi } from "vitest";
import { initialStageState, readPausePreference, stageReducer, writePausePreference } from "./stage-state";

describe("stage state", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
  });

  const start = initialStageState(false);

  it("starts on stop 1, explored", () => {
    expect(start).toEqual({ active: 0, explored: [0], paused: false });
  });

  it("going to a stop marks it explored once", () => {
    const s = stageReducer(start, { type: "go", index: 2 });
    expect(s).toEqual({ active: 2, explored: [0, 2], paused: false });
    expect(stageReducer(s, { type: "go", index: 2 }).explored).toEqual([0, 2]);
  });

  it("ignores stops that do not exist", () => {
    expect(stageReducer(start, { type: "go", index: -1 })).toBe(start);
    expect(stageReducer(start, { type: "go", index: 5 })).toBe(start);
  });

  it("reset returns to stop 1 and keeps the pause choice", () => {
    const paused = stageReducer(stageReducer(start, { type: "go", index: 4 }), { type: "pause", paused: true });
    expect(stageReducer(paused, { type: "reset" })).toEqual({ active: 0, explored: [0], paused: true });
  });

  it("remembers pause for the session", () => {
    expect(readPausePreference()).toBe(false);
    writePausePreference(true);
    expect(readPausePreference()).toBe(true);
  });

  it("plays and does not crash when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(readPausePreference()).toBe(false);
    expect(() => writePausePreference(true)).not.toThrow();
  });
});
