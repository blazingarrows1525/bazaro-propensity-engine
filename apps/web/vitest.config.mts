import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // `server-only` is resolved by Next.js itself; in unit tests it is a no-op.
      "server-only": fileURLToPath(new URL("./src/test/server-only-stub.ts", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./src/test/setup.ts"],
    // The first test in a file pays for transforming its imports (pages, Recharts, Radix): on a cold
    // CI runner or a bind-mounted volume that alone can exceed Vitest's 5 s default.
    testTimeout: 20_000,
    // unit tests exercise the full local build; deployment.test.ts checks the public defaults
    env: { BAZARO_DATA_PUBLICATION: "full", NEXT_PUBLIC_BAZARO_DEPLOYMENT: "local" },
  },
});
