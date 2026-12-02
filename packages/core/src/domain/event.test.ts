import { describe, expect, it } from "vitest";
import { Event, type Question } from "./event.ts";

const question = (id: string, optionCount = 2): Question => ({
  id,
  text: `Question ${id}`,
  options: Array.from({ length: optionCount }, (_, index) => ({
    id: `${id}-option-${index + 1}`,
    label: `Option ${index + 1}`,
  })),
});

const event = (questions: readonly Question[]): Event => ({
  id: "event-1",
  createdAt: new Date("2026-12-01T10:00:00Z"),
  companyId: "company-1",
  key: "order-delivered",
  name: "Order delivered",
  questions,
});

const questionsOf = (count: number) =>
  Array.from({ length: count }, (_, index) => question(`q${index + 1}`));

describe("Event.validate", () => {
  it.each([1, 2, 3])("accepts an event with %i question(s)", (count) => {
    expect(Event.validate(event(questionsOf(count)))).toEqual({ ok: true });
  });

  it.each([0, 4])("rejects an event with %i questions", (count) => {
    expect(Event.validate(event(questionsOf(count)))).toEqual({
      ok: false,
      error: "invalid-question-count",
    });
  });

  it("rejects a question with fewer than 2 options", () => {
    const questions = [question("q1"), question("q2", 1)];

    expect(Event.validate(event(questions))).toEqual({ ok: false, error: "too-few-options" });
  });
});
