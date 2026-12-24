import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { resolve } from "path";

// A calendar date read in the viewer's own zone instead of UTC lands on the day before, but only
// west of UTC. CI runs in UTC, where that mistake is invisible, so every run is pinned to Beth's zone.
process.env.TZ = "America/Edmonton";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/__tests__/setup.ts"],
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    passWithNoTests: true,
    // Vitest 5 turns this on by default. A mock cleared behind a test's back can hide a call the
    // test should have seen, so each file keeps clearing its own until that is decided on purpose.
    clearMocks: false,
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      include: ["src/**/*.{ts,tsx}"],
      exclude: [
        "src/__tests__/**",
        "src/generated/**",
        "src/**/*.test.{ts,tsx}",
        "src/app/manifest.ts",
      ],
    },
  },
  resolve: {
    alias: {
      "@": resolve(__dirname, "./src"),
    },
  },
});
