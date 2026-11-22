import { defineConfig, devices } from "@playwright/test";

/**
 * Runs in Docker (docker compose --profile tools run --rm web-e2e) against:
 *   BASE_URL    the local Docker build with the API connected  (default http://localhost:3000)
 *   PUBLIC_URL  the analytics-only build, no API               (default http://localhost:3001)
 */
export default defineConfig({
  testDir: "./e2e",
  outputDir: "./test-results/artifacts",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  reporter: [["list"], ["json", { outputFile: "test-results/results.json" }]],
  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:3000",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } }],
});
