import { describe, expect, it } from "vitest";
import { Survey } from "./survey.ts";

describe("Survey.expiresAt", () => {
  it("is 7 days after the event happened", () => {
    expect(Survey.expiresAt(new Date("2026-12-01T10:00:00Z"))).toEqual(
      new Date("2026-12-08T10:00:00Z"),
    );
  });
});

describe("Survey.isInFuture", () => {
  const now = new Date("2026-12-02T09:00:00Z");

  it.each([
    ["in the past", "2026-12-01T10:00:00Z", false],
    ["now", "2026-12-02T09:00:00Z", false],
    ["within 5 minutes of clock skew", "2026-12-02T09:05:00Z", false],
    ["beyond the clock skew", "2026-12-02T09:05:01Z", true],
  ])("an event %s: %s → %s", (_case, occurredAt, expected) => {
    expect(Survey.isInFuture(new Date(occurredAt), now)).toBe(expected);
  });
});
