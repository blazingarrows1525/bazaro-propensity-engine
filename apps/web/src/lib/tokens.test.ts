import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { COLORS, TOKEN_TO_CSS } from "./tokens";

const css = readFileSync(resolve(process.cwd(), "src/app/globals.css"), "utf-8");

function cssVar(name: string): string | undefined {
  return new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`).exec(css)?.[1]?.toLowerCase();
}

function luminance(hex: string) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
}
const contrast = (a: string, b: string) => {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (l1 + 0.05) / (l2 + 0.05);
};

describe("breakpoints", () => {
  // the utility classes' breakpoints are in rem, so they move when a reader enlarges their text; a pixel
  // breakpoint beside them would split the layout (found at 1440 px with 200 % text: no Pause button)
  it("are written in rem, never in pixels", () => {
    expect(css.match(/@media[^{]*\b\d[\d.]*px/g)).toBeNull();
    for (const file of ["landing/hero-visual.tsx", "landing/observatory/observatory-context.tsx", "landing/observatory/chapter-sync.ts"]) {
      expect(readFileSync(resolve(process.cwd(), "src/components", file), "utf-8")).not.toMatch(/(min|max)-width: ?[\d.]+px/);
    }
  });
});

describe("design tokens", () => {
  it.each(Object.entries(TOKEN_TO_CSS))("chart colour %s mirrors the CSS token", (key, cssName) => {
    expect(cssVar(cssName)).toBe(COLORS[key as keyof typeof COLORS]);
  });

  const paper = "#fbfbf8";
  it.each([
    ["--foreground", 4.5],
    ["--text-muted", 4.5],
    ["--target-a", 4.5],
    ["--target-b", 4.5],
    ["--accent-gold-text", 4.5],
    ["--warning", 4.5],
    ["--danger", 4.5],
    ["--success", 4.5],
    ["--border-control", 3],
  ])("%s meets %s:1 on paper (WCAG AA)", (name, min) => {
    expect(contrast(cssVar(name)!, paper)).toBeGreaterThanOrEqual(min);
  });

  it.each(["--foreground", "--text-muted", "--target-a", "--target-b", "--warning"])("%s stays readable on the sunken surface of quiet notes", (name) => {
    expect(contrast(cssVar(name)!, cssVar("--surface-sunken")!)).toBeGreaterThanOrEqual(4.5);
  });

  it("never uses the gold fill as text colour (it is below 4.5:1)", () => {
    expect(contrast(cssVar("--accent-gold")!, paper)).toBeLessThan(4.5);
    expect(css).not.toMatch(/text-gold(?!-text)/);
  });
});
