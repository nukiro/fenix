import type { Entity } from "./entity.ts";

/** Telling the people behind a finding what was done; `createdAt` is when the loop was closed. */
export type Closure = Entity & {
  readonly actionId: string;
};
