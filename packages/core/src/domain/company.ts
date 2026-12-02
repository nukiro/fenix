import type { Entity } from "./entity.ts";

export type Company = Entity & {
  readonly name: string;
};
