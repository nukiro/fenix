import { describe, expect, it } from "vitest";
import { fileKind } from "./file-kind.ts";

describe("fileKind", () => {
  it.each([
    ["STACK.md", "docs"],
    [".claude/agents/worker.md", "docs"],
    ["tools/review/src/report.ts", "code"],
    ["apps/web/src/app/page.tsx", "code"],
    ["tools/review/src/report.test.ts", "test"],
    ["apps/web/src/app/page.test.tsx", "test"],
  ])("%s is %s", (path, kind) => {
    expect(fileKind(path)).toBe(kind);
  });

  it.each(["package.json", "pnpm-lock.yaml", "Dockerfile", "tools/review/client/viewer.js"])(
    "%s has no kind",
    (path) => {
      expect(fileKind(path)).toBeUndefined();
    },
  );
});
