/**
 * Chart colours. SVG chart marks need concrete colour values, so these mirror the CSS tokens in
 * src/app/globals.css; src/lib/tokens.test.ts fails if the two drift apart.
 */
export const COLORS = {
  ink: "#161d4f",
  muted: "#474e78",
  targetA: "#1a5fd0",
  targetATint: "#dce8fd",
  targetB: "#98298a",
  targetBTint: "#f9e2f5",
  gold: "#ffb61e",
  baseline: "#868cab",
  warning: "#7d4300",
  grid: "#d0d8ea",
  surface: "#ffffff",
  external: "#474e78",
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
