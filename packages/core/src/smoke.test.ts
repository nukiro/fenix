import { describe, expect, it } from "vitest";

describe("@fenix/core", () => {
  it("runs its tests", () => {
    expect(import.meta.dirname).toMatch(/packages\/core\/src$/);
  });
});
