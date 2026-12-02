import { describe, expect, it } from "vitest";
import { createEvent, type Question } from "./event.ts";

const question = (id: string, optionCount = 2): Question => ({
  id,
  text: `Question ${id}`,
  options: Array.from({ length: optionCount }, (_, index) => ({
    id: `${id}-option-${index + 1}`,
    label: `Option ${index + 1}`,
  })),
});

const eventInput = (questions: readonly Question[]) => ({
  id: "event-1",
  companyId: "company-1",
  key: "order-delivered",
  name: "Order delivered",
  questions,
});

describe("createEvent", () => {
  it.each([1, 2, 3])("creates an event with %i question(s)", (count) => {
    const questions = Array.from({ length: count }, (_, index) => question(`q${index + 1}`));

    const result = createEvent(eventInput(questions));

    expect(result).toEqual({ ok: true, event: eventInput(questions) });
  });

  it.each([0, 4])("rejects an event with %i questions", (count) => {
    const questions = Array.from({ length: count }, (_, index) => question(`q${index + 1}`));

    expect(createEvent(eventInput(questions))).toEqual({
      ok: false,
      error: "invalid-question-count",
    });
  });

  it("rejects a question with fewer than 2 options", () => {
    const questions = [question("q1"), question("q2", 1)];

    expect(createEvent(eventInput(questions))).toEqual({ ok: false, error: "too-few-options" });
  });
});
