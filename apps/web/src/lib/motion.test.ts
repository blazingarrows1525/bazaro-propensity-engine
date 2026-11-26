import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { MOTION, SCENE_COLORS } from "./motion";
import { COLORS } from "./tokens";

const css = readFileSync(resolve(process.cwd(), "src/app/globals.css"), "utf-8");
const reducedBlock = /@media \(prefers-reduced-motion: reduce\)\s*\{\s*:root\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";

describe("motion tokens", () => {
  it("button transition token mirrors --motion-fast", () => {
    const fast = /:root\s*\{[^}]*--motion-fast:\s*(\d+)ms/.exec(css)?.[1];
    expect(Number(fast)).toBe(MOTION.buttonMs);
  });

  it("reduced motion zeroes the CSS durations", () => {
    expect(reducedBlock).toMatch(/--motion-fast:\s*0ms/);
    expect(reducedBlock).toMatch(/--motion-base:\s*0ms/);
  });

  it("scene colours reuse the brand tokens", () => {
    expect(SCENE_COLORS.ink).toBe(COLORS.ink);
    expect(SCENE_COLORS.targetA).toBe(COLORS.targetA);
    expect(SCENE_COLORS.targetB).toBe(COLORS.targetB);
    expect(SCENE_COLORS.gold).toBe(COLORS.gold);
  });
});
