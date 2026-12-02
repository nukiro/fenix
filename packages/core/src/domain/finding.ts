import type { Entity } from "./entity.ts";

/** A problem detected across responses, backed by evidence. */
export type Finding = Entity & {
  readonly eventId: string;
  readonly summary: string;
  readonly evidence: string;
  /** The responses behind the finding: their people learn what was done. */
  readonly responseIds: readonly string[];
  /** Whether the company found it useful; null until it says. */
  readonly useful: boolean | null;
};
