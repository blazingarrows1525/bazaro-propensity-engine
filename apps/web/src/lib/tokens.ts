/**
 * Chart colours. SVG chart marks need concrete colour values, so these mirror the CSS tokens in
 * src/app/globals.css; src/lib/tokens.test.ts fails if the two drift apart.
 */
export const COLORS = {
  ink: "#14213d",
  muted: "#4a5568",
  targetA: "#2a6f97",
  targetATint: "#e3eef5",
  targetB: "#7a4f8c",
  targetBTint: "#f0e8f4",
  gold: "#c08a2a",
  baseline: "#8a8a8a",
  warning: "#8a4b00",
  grid: "#d5dbe1",
  surface: "#ffffff",
  external: "#4a5568",
} as const;

export const TOKEN_TO_CSS: Record<keyof typeof COLORS, string> = {
  ink: "--foreground",
  muted: "--text-muted",
  targetA: "--target-a",
  targetATint: "--target-a-tint",
  targetB: "--target-b",
  targetBTint: "--target-b-tint",
  gold: "--accent-gold",
  baseline: "--baseline",
  warning: "--warning",
  grid: "--border-subtle",
  surface: "--surface",
  external: "--external",
};
