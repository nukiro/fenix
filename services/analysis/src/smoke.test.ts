import { describe, expect, it } from "vitest";

describe("@fenix/analysis", () => {
  it("runs its tests", () => {
    expect(import.meta.dirname).toMatch(/services\/analysis\/src$/);
  });
});
