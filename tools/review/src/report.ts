/** How carefully the human reviewer should read a file. */
export type Priority = "must" | "should" | "optional";

export const PRIORITIES: readonly Priority[] = ["must", "should", "optional"];

/** The worker's note on one changed file: why it matters and how it relates to the plan. */
export type FileNote = {
  readonly path: string;
  readonly priority: Priority;
  /** What the file is and what it's for, for context: "the Company types", "the business logic". */
  readonly purpose?: string;
  readonly explanation: string;
  readonly decision?: string;
};

export type StartHere = { readonly path: string; readonly why: string };

export type DecisionOutsidePlan = {
  readonly decision: string;
  readonly why: string;
  readonly issue?: number;
};

export type LayerNote = { readonly name: string; readonly look: string };

/** The PR at a glance, for the viewer's home page. */
export type Overview = {
  readonly startHere: readonly StartHere[];
  /** Mermaid source, as GitHub draws it. */
  readonly flow?: string;
  readonly decisionsOutsidePlan: readonly DecisionOutsidePlan[];
  readonly layers: readonly LayerNote[];
};

/** What the worker writes to `.review/<pr>/notes.json`. Files are listed in reading order. */
export type Notes = {
  readonly overview?: Overview;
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
  readonly purpose?: string;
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
  readonly overview?: Overview;
  readonly files: readonly ReportFile[];
};
