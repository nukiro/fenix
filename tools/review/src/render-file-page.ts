import type { CheckState } from "./check-state.ts";
import { escapeHtml } from "./escape-html.ts";
import { highlightLines } from "./highlight-lines.ts";
import type { DiffSide, LineComment } from "./ports/pull-request-comments.ts";
import { renderLayout } from "./render-layout.ts";
import type { Report, ReportFile } from "./report.ts";

export type FileView = "diff" | "full";

export type CommentTarget = { readonly side: DiffSide; readonly line: number };

export type RenderFilePageInput = {
  readonly report: Report;
  readonly index: number;
  readonly view: FileView;
  readonly state: CheckState;
  /** The PR's review comments; only this file's are shown. */
  readonly comments?: readonly LineComment[];
  /** The diff line whose comment form is open. */
  readonly commentAt?: CommentTarget;
};

/** `L-RIGHT-12`: the anchor of a diff line, where a comment form or post leads back to. */
export const lineAnchor = ({ side, line }: CommentTarget): string => `L-${side}-${line}`;

/** A line number that opens the comment form under its line. */
const lineLink = (index: number, side: DiffSide, line: number | undefined): string => {
  if (line === undefined) return "";
  const anchor = lineAnchor({ side, line });
  return `<a id="${anchor}" href="/files/${index}?comment=${side}:${line}#${anchor}">${line}</a>`;
};

const renderThread = (comments: readonly LineComment[]): string =>
  `<tr class="thread"><td colspan="3">${comments
    .map(({ author, body, pending }) => {
      const badge = pending ? ' <span class="badge pending">pending</span>' : "";
      return `<div class="comment"><strong>${escapeHtml(author)}</strong>${badge}<p>${escapeHtml(body)}</p></div>`;
    })
    .join("")}</td></tr>`;

const renderCommentForm = (index: number, target: CommentTarget): string =>
  `<tr class="comment-form"><td colspan="3"><form method="post" action="/files/${index}/comments"><input type="hidden" name="side" value="${target.side}"><input type="hidden" name="line" value="${target.line}"><textarea name="body" required autofocus></textarea>
<p>Goes to your pending review on GitHub; submit it there.</p><button>Comment</button> <a href="/files/${index}#${lineAnchor(target)}">Cancel</a></form></td></tr>`;

const renderDiff = (
  file: ReportFile,
  index: number,
  comments: readonly LineComment[],
  commentAt: CommentTarget | undefined,
): string => {
  const before = highlightLines(file.before ?? "", file.path);
  const after = highlightLines(file.after ?? "", file.path);
  const at = (side: DiffSide, line: number | undefined) =>
    line === undefined ? [] : comments.filter((c) => c.side === side && c.line === line);
  const isTarget = (side: DiffSide, line: number | undefined) =>
    commentAt?.side === side && commentAt.line === line;

  const rows = file.hunks.flatMap((hunk) => [
    `<tr class="hunk"><td colspan="3">${escapeHtml(hunk.header)}</td></tr>`,
    ...hunk.lines.flatMap((line) => {
      const html =
        (line.kind === "del" ? before[(line.oldLine ?? 0) - 1] : after[(line.newLine ?? 0) - 1]) ??
        escapeHtml(line.text);
      const row = `<tr class="${line.kind}"><td>${lineLink(index, "LEFT", line.oldLine)}</td><td>${lineLink(index, "RIGHT", line.newLine)}</td><td><code>${html}</code></td></tr>`;
      const threads = [at("LEFT", line.oldLine), at("RIGHT", line.newLine)]
        .filter((thread) => thread.length > 0)
        .map(renderThread);
      const form =
        commentAt && (isTarget("LEFT", line.oldLine) || isTarget("RIGHT", line.newLine))
          ? [renderCommentForm(index, commentAt)]
          : [];
      return [row, ...threads, ...form];
    }),
  ]);
  return `<table class="code">${rows.join("\n")}</table>`;
};

const renderFull = (file: ReportFile): string => {
  const source = file.status === "deleted" ? file.before : file.after;
  const rows = highlightLines(source ?? "", file.path).map(
    (html, index) => `<tr><td>${index + 1}</td> <td><code>${html}</code></td></tr>`,
  );
  return `<table class="code">${rows.join("\n")}</table>`;
};

/** "a › b › test" names grouped by their describe path ("a › b"), in order; top-level tests have none. */
const renderTestNames = (names: readonly string[]): string => {
  const groups = new Map<string, string[]>();
  for (const name of names) {
    const cut = name.lastIndexOf(" › ");
    const describe = cut === -1 ? "" : name.slice(0, cut);
    const test = cut === -1 ? name : name.slice(cut + " › ".length);
    groups.set(describe, [...(groups.get(describe) ?? []), test]);
  }
  return [...groups]
    .map(([describe, tests]) => {
      const heading = describe === "" ? "" : `<h3>${escapeHtml(describe)}</h3>`;
      const items = tests.map((test) => `<li>${escapeHtml(test)}</li>`).join("");
      return `${heading}<ul class="tests">${items}</ul>`;
    })
    .join("");
};

const renderNotes = (file: ReportFile): string => {
  const purpose = file.purpose ? `<h2>Purpose</h2><p>${escapeHtml(file.purpose)}</p>` : "";
  const notes = file.explanation
    ? `<h2>Why it matters</h2><p>${escapeHtml(file.explanation)}</p>`
    : "<p>No notes for this file.</p>";
  const decision = file.decision ? `<h2>Plan decision</h2><p>${escapeHtml(file.decision)}</p>` : "";
  const tests =
    file.tests && file.tests.names.length > 0
      ? `<h2>Tests</h2><p><code>${escapeHtml(file.tests.path)}</code></p>${renderTestNames(file.tests.names)}`
      : "<h2>Tests</h2><p>No tests found.</p>";
  return purpose + notes + decision + tests;
};

/** One page per file: index by priority on the left, the code in the middle, the worker's notes on the right. */
export const renderFilePage = ({
  report,
  index,
  view,
  state,
  comments = [],
  commentAt,
}: RenderFilePageInput): string => {
  const file = report.files[index];
  if (!file) throw new Error(`No file at index ${index}.`);
  const fileComments = comments.filter((comment) => comment.path === file.path);
  const isChecked = state.checked.has(file.path);
  const viewLink = (target: FileView, label: string) =>
    `<a href="/files/${index}?view=${target}"${view === target ? ' aria-current="page"' : ""}>${label}</a>`;
  const next =
    index + 1 < report.files.length ? `<a href="/files/${index + 1}">Next file →</a>` : "";
  const code = file.binary
    ? "<p>Binary file: no preview.</p>"
    : view === "diff"
      ? renderDiff(file, index, fileComments, commentAt)
      : renderFull(file);

  const button = isChecked
    ? '<button class="reviewed">✓ Reviewed (undo)</button>'
    : "<button>Mark as reviewed</button>";
  const main = `<header><strong>${escapeHtml(file.path)}</strong> <span>${file.status}</span> ${viewLink("diff", "Diff")} ${viewLink("full", "Full file")}
<form method="post" action="/files/${index}/check">${button}</form> ${next}</header>
${code}`;
  return renderLayout({
    report,
    state,
    current: index,
    main,
    aside: renderNotes(file),
  });
};
