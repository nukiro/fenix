import { describe, expect, it } from "vitest";
import { Survey } from "./survey.ts";

describe("Survey.expiresAt", () => {
  it("is 7 days after the event happened", () => {
    expect(Survey.expiresAt(new Date("2026-12-01T10:00:00Z"))).toEqual(
      new Date("2026-12-08T10:00:00Z"),
    );
  });
});
