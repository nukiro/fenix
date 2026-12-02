import { describe, expect, it } from "vitest";

describe("@fenix/web", () => {
  it("runs its tests", () => {
    expect(expect.getState().testPath).toMatch(/apps\/web\/src\/smoke\.test\.ts$/);
  });
});
