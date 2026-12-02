import { describe, expect, it } from "vitest";

describe("@fenix/web", () => {
  it("runs its tests", () => {
    expect(import.meta.dirname).toMatch(/apps\/web\/src$/);
  });
});
