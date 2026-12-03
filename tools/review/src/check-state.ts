/** The reviewer's progress on one head commit: files checked and whether `human-review` was set. */
export type CheckState = {
  readonly checked: ReadonlySet<string>;
  readonly passed: boolean;
};

export const EMPTY_CHECK_STATE: CheckState = { checked: new Set(), passed: false };
