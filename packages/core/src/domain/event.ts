export type Option = {
  readonly id: string;
  readonly label: string;
};

/** Single-choice question: the person picks one option with a tap. */
export type Question = {
  readonly id: string;
  readonly text: string;
  readonly options: readonly Option[];
};

/**
 * An event type a company defines (e.g. "order delivered") with the questions to ask about it.
 * Each time a person lives it, fenix records a survey.
 */
export type Event = {
  readonly id: string;
  readonly companyId: string;
  readonly key: string;
  readonly name: string;
  readonly questions: readonly Question[];
};

export type CreateEventError = "invalid-question-count" | "too-few-options";

export type CreateEventResult =
  | { readonly ok: true; readonly event: Event }
  | { readonly ok: false; readonly error: CreateEventError };

const MIN_QUESTIONS = 1;
// Short surveys get answered: never more than 3 questions (FOUNDATIONS.md, glossary).
const MAX_QUESTIONS = 3;
const MIN_OPTIONS = 2;

export const createEvent = (input: Event): CreateEventResult => {
  const questionCount = input.questions.length;
  if (questionCount < MIN_QUESTIONS || questionCount > MAX_QUESTIONS) {
    return { ok: false, error: "invalid-question-count" };
  }
  if (input.questions.some((question) => question.options.length < MIN_OPTIONS)) {
    return { ok: false, error: "too-few-options" };
  }
  return { ok: true, event: input };
};
