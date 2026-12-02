import { describe, expect, it } from "vitest";

describe("@fenix/analysis", () => {
  it("runs its tests", () => {
    expect(expect.getState().testPath).toMatch(/services\/analysis\/src\/smoke\.test\.ts$/);
  });
});
