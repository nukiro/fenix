export type Answer = {
  readonly questionId: string;
  readonly optionId: string;
};

/** One person's answers to one survey. */
export type Response = {
  readonly id: string;
  readonly surveyId: string;
  readonly answers: readonly Answer[];
};
