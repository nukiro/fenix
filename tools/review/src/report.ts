/** How carefully the human reviewer should read a file. */
export type Priority = "must" | "should" | "optional";

export const PRIORITIES: readonly Priority[] = ["must", "should", "optional"];

/** The worker's note on one changed file: why it matters and how it relates to the plan. */
export type FileNote = {
  readonly path: string;
  readonly priority: Priority;
  readonly explanation: string;
  readonly decision?: string;
};

/** What the worker writes to `.review/<pr>/notes.json`. Files are listed in reading order. */
export type Notes = {
  readonly files: readonly FileNote[];
};

export type DiffLine = {
  readonly kind: "add" | "del" | "context";
  readonly text: string;
  readonly oldLine?: number;
  readonly newLine?: number;
};

export type Hunk = {
  readonly header: string;
  readonly lines: readonly DiffLine[];
};

export type FileDiff = {
  readonly path: string;
  readonly oldPath?: string;
  readonly status: "added" | "modified" | "deleted" | "renamed";
  readonly binary: boolean;
  readonly hunks: readonly Hunk[];
};

export type FileTests = {
  readonly path: string;
  readonly names: readonly string[];
};

export type ReportFile = FileDiff & {
  readonly priority: Priority;
  readonly explanation?: string;
  readonly decision?: string;
  /** Full file at the merge base; absent when added or binary. */
  readonly before?: string;
  /** Full file at head; absent when deleted or binary. */
  readonly after?: string;
  readonly tests?: FileTests;
};

/** The self-contained bundle in `.review/<pr>/report.json`: everything the viewer needs. */
export type Report = {
  readonly pr: number;
  readonly title: string;
  readonly url: string;
  readonly base: string;
  readonly head: string;
  readonly files: readonly ReportFile[];
};
