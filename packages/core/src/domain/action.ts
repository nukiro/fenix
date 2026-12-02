/** What the company does about a finding, even if nothing changed. */
export type Action = {
  readonly id: string;
  readonly findingId: string;
  readonly text: string;
};
