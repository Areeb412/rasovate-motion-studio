import { defineConfig } from "vitest/config";

// unit: parallel workers (Vitest built-in); render: golden frames and render-cost tests, one file at a time.
export default defineConfig({
  test: {
    testTimeout: 600_000,
    hookTimeout: 600_000,
    projects: [
      { test: { name: "unit", include: ["tests/unit/**/*.test.ts"], pool: "threads", fileParallelism: true } },
      { test: { name: "render", include: ["tests/golden/**/*.test.ts", "tests/render/**/*.test.ts"], pool: "forks", fileParallelism: false, testTimeout: 900_000 } },
    ],
  },
});
