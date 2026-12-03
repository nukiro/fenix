export type DiffSide = "LEFT" | "RIGHT";

/** A review comment on one line of the PR's diff: LEFT is the base, RIGHT the head. */
export type LineComment = {
  readonly path: string;
  readonly side: DiffSide;
  readonly line: number;
  readonly body: string;
  readonly author: string;
  /** Part of the reviewer's own review that isn't submitted yet: only they see it. */
  readonly pending: boolean;
};

export type NewLineComment = {
  readonly path: string;
  readonly side: DiffSide;
  readonly line: number;
  readonly body: string;
};

/** GitHub review comments, as the person reviewing. */
export interface PullRequestComments {
  list(pr: number): Promise<readonly LineComment[]>;
  /** Adds the comment to the reviewer's pending review, started on `head` if there is none. */
  add(pr: number, head: string, comment: NewLineComment): Promise<void>;
}
