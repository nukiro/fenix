import { defineConfig } from "vitest/config";

const sources = "{packages,apps,services,tools}/*/src/**/*.{ts,tsx}";

// Vitest requires a default export.
export default defineConfig({
  test: {
    projects: ["packages/*", "apps/*", "services/*", "tools/*"],
    coverage: {
      provider: "v8",
      include: [sources],
      exclude: [
        "**/*.test.{ts,tsx}",
        // Next.js routing files are framework UI with no logic of their own.
        "apps/web/src/app/**/{layout,page}.tsx",
        // Declarative schema: its lazy references are only read by drizzle-kit to generate
        // migrations; integration tests cover its behavior through those migrations.
        "packages/core/src/adapters/db/schema.ts",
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
