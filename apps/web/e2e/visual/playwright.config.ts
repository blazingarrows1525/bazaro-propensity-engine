import { defineConfig } from "@playwright/test";

/**
 * Loop 8 visual capture, run on demand (the normal e2e run matches *.spec.ts only):
 *   bash scripts/frontend/visual_capture.sh <set>     a screenshot set of the running Docker stack
 *   bash scripts/frontend/visual_compare.sh <A> <B>   side-by-side pairs of two sets
 * Software WebGL (SwiftShader), as in the e2e specs, so the 3D scene runs in headless Chromium.
 */
const OUT = process.env.VISUAL_OUT ?? "/e2e/visual-shots/scratch";

export default defineConfig({
  testDir: ".",
  testMatch: "*.visual.ts",
  outputDir: "../../test-results/visual",
  timeout: 300_000,
  expect: { timeout: 15_000 },
  retries: 0,
  workers: 2,
  fullyParallel: true,
  reporter: [["list"], ["json", { outputFile: process.env.VISUAL_REPORT ?? `${OUT}/run.json` }]],
  globalTeardown: "./probe-merge.ts",
  use: {
    launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] },
    trace: "off",
  },
});
