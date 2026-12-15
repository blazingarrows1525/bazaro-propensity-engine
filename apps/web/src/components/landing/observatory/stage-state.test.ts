import { afterEach, describe, expect, it, vi } from "vitest";
import { initialStageState, readPausePreference, stageReducer, writePausePreference } from "./stage-state";

describe("stage state", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
  });

  const start = initialStageState(false);

  it("starts on stop 1, whole and closed", () => {
    expect(start).toEqual({ active: 0, explored: [0], paused: false, home: true, open: false, resets: 0 });
  });

  it("going to a stop marks it explored once", () => {
    const s = stageReducer(start, { type: "go", index: 2 });
    expect(s).toEqual({ active: 2, explored: [0, 2], paused: false, home: false, open: false, resets: 0 });
    expect(stageReducer(s, { type: "go", index: 2 }).explored).toEqual([0, 2]);
  });

  it("ignores stops that do not exist", () => {
    expect(stageReducer(start, { type: "go", index: -1 })).toBe(start);
    expect(stageReducer(start, { type: "go", index: 5 })).toBe(start);
  });

  it("reset returns to stop 1 and keeps the pause choice", () => {
    const paused = stageReducer(stageReducer(start, { type: "go", index: 4 }), { type: "pause", paused: true });
    expect(stageReducer(paused, { type: "reset" })).toEqual({ active: 0, explored: [0], paused: true, home: true, open: false, resets: 1 });
  });

  it("a reset pressed on the first view still counts, so a drag there is undone (I4)", () => {
    const once = stageReducer(start, { type: "reset" });
    expect(once).not.toEqual(start);
    expect(stageReducer(once, { type: "reset" }).resets).toBe(2);
  });

  it("opens and closes without changing the stop, and a stop closes it again", () => {
    const opened = stageReducer(start, { type: "open", open: true });
    expect(opened).toEqual({ ...start, open: true });
    expect(stageReducer(opened, { type: "open", open: true })).toBe(opened);
    expect(stageReducer(opened, { type: "go", index: 1 })).toMatchObject({ active: 1, open: false, home: false });
  });

  it("scrolling back above the first chapter shows the whole instrument again and keeps the visited stops", () => {
    const s = stageReducer(stageReducer(start, { type: "go", index: 3 }), { type: "home" });
    expect(s).toMatchObject({ active: 0, home: true, explored: [0, 3] });
    expect(stageReducer(s, { type: "home" })).toBe(s);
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
