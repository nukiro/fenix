import type { CheckState } from "./check-state.ts";
import { escapeHtml } from "./escape-html.ts";
import { highlightLines } from "./highlight-lines.ts";
import { renderLayout } from "./render-layout.ts";
import type { Report, ReportFile } from "./report.ts";

export type FileView = "diff" | "full";

export type RenderFilePageInput = {
  readonly report: Report;
  readonly index: number;
  readonly view: FileView;
  readonly state: CheckState;
};

const renderDiff = (file: ReportFile): string => {
  const before = highlightLines(file.before ?? "", file.path);
  const after = highlightLines(file.after ?? "", file.path);
  const rows = file.hunks.flatMap((hunk) => [
    `<tr class="hunk"><td colspan="3">${escapeHtml(hunk.header)}</td></tr>`,
    ...hunk.lines.map((line) => {
      const html =
        (line.kind === "del" ? before[(line.oldLine ?? 0) - 1] : after[(line.newLine ?? 0) - 1]) ??
        escapeHtml(line.text);
      return `<tr class="${line.kind}"><td>${line.oldLine ?? ""}</td><td>${line.newLine ?? ""}</td><td><code>${html}</code></td></tr>`;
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

const renderNotes = (file: ReportFile): string => {
  const notes = file.explanation
    ? `<h2>Why it matters</h2><p>${escapeHtml(file.explanation)}</p>`
    : "<p>No notes for this file.</p>";
  const decision = file.decision ? `<h2>Plan decision</h2><p>${escapeHtml(file.decision)}</p>` : "";
  const tests =
    file.tests && file.tests.names.length > 0
      ? `<h2>Tests</h2><p><code>${escapeHtml(file.tests.path)}</code></p><ul>${file.tests.names
          .map((name) => `<li>${escapeHtml(name)}</li>`)
          .join("")}</ul>`
      : "<h2>Tests</h2><p>No tests found.</p>";
  return notes + decision + tests;
};

/** One page per file: index by priority on the left, the code in the middle, the worker's notes on the right. */
export const renderFilePage = ({ report, index, view, state }: RenderFilePageInput): string => {
  const file = report.files[index];
  if (!file) throw new Error(`No file at index ${index}.`);
  const isChecked = state.checked.has(file.path);
  const viewLink = (target: FileView, label: string) =>
    `<a href="/files/${index}?view=${target}"${view === target ? ' aria-current="page"' : ""}>${label}</a>`;
  const next =
    index + 1 < report.files.length ? `<a href="/files/${index + 1}">Next file →</a>` : "";
  const code = file.binary
    ? "<p>Binary file: no preview.</p>"
    : view === "diff"
      ? renderDiff(file)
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
    title: file.path,
    main,
    aside: renderNotes(file),
  });
};
