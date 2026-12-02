/** Telling the people behind a finding what was done. */
export type Closure = {
  readonly id: string;
  readonly actionId: string;
  readonly closedAt: Date;
};
