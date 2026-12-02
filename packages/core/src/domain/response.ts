import type { Entity } from "./entity.ts";

export type Answer = {
  readonly questionId: string;
  readonly optionId: string;
};

/** One person's answers to one survey. */
export type Response = Entity & {
  readonly surveyId: string;
  readonly answers: readonly Answer[];
};
