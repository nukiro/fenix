import type { Entity } from "./entity.ts";

/** What the company does about a finding, even if nothing changed. */
export type Action = Entity & {
  readonly findingId: string;
  readonly text: string;
};
