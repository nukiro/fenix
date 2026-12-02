import { describe, expect, it } from "vitest";

describe("@fenix/core", () => {
  it("runs its tests", () => {
    expect(expect.getState().testPath).toMatch(/packages\/core\/src\/smoke\.test\.ts$/);
  });
});
