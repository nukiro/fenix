import type { CheckState } from "../check-state.ts";

/** The reviewer's checks, per PR and head commit: a new commit starts from zero. */
export interface CheckStore {
  load(pr: number, head: string): Promise<CheckState>;
  save(pr: number, head: string, state: CheckState): Promise<void>;
}
