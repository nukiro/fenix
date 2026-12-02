import { defineConfig } from "vitest/config";

const sources = "{packages,apps,services}/*/src/**/*.{ts,tsx}";

// Vitest requires a default export.
export default defineConfig({
  test: {
    projects: ["packages/*", "apps/*", "services/*"],
    coverage: {
      provider: "v8",
      include: [sources],
      exclude: [
        "**/*.test.{ts,tsx}",
        // Next.js routing files are framework UI with no logic of their own.
        "apps/web/src/app/**/{layout,page}.tsx",
      ],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        statements: 80,
      },
    },
  },
});
