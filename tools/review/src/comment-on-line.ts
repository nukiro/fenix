import type { DiffSide, PullRequestComments } from "./ports/pull-request-comments.ts";
import type { Report } from "./report.ts";

export type CommentOnLineResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly error: "empty" | "not-in-diff" };

export type CommentOnLineInput = {
  readonly report: Report;
  readonly path: string;
  readonly side: DiffSide;
  readonly line: number;
  readonly body: string;
};

/** GitHub only takes comments on lines inside the diff: LEFT has old lines, RIGHT new ones. */
const isInDiff = ({ report, path, side, line }: CommentOnLineInput): boolean =>
  report.files
    .find((file) => file.path === path)
    ?.hunks.some((hunk) =>
      hunk.lines.some((diffLine) =>
        side === "LEFT" ? diffLine.oldLine === line : diffLine.newLine === line,
      ),
    ) ?? false;

/** Adds the reviewer's comment on a diff line to their pending review on the report's head. */
export const commentOnLine = async (
  deps: { readonly comments: PullRequestComments },
  input: CommentOnLineInput,
): Promise<CommentOnLineResult> => {
  const body = input.body.trim();
  if (body === "") return { ok: false, error: "empty" };
  if (!isInDiff(input)) return { ok: false, error: "not-in-diff" };
  const { report, path, side, line } = input;
  await deps.comments.add(report.pr, report.head, { path, side, line, body });
  return { ok: true };
};
