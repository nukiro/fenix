import type { CheckState } from "./check-state.ts";
import { highlightLines } from "./highlight-lines.ts";
import { PRIORITIES, type Priority, type Report, type ReportFile } from "./report.ts";

export type FileView = "diff" | "full";

export type RenderFilePageInput = {
  readonly report: Report;
  readonly index: number;
  readonly view: FileView;
  readonly state: CheckState;
};

const PRIORITY_LABEL: Readonly<Record<Priority, string>> = {
  must: "Must",
  should: "Should",
  optional: "Optional",
};

/** Every piece of report text goes through here: a PR must never inject markup (HARDENING.md). */
const escapeHtml = (text: string): string =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const renderIndex = (report: Report, current: number, checked: ReadonlySet<string>): string =>
  PRIORITIES.map((priority) => {
    const files = report.files
      .map((file, index) => ({ file, index }))
      .filter(({ file }) => file.priority === priority);
    if (files.length === 0) return "";
    const done = files.filter(({ file }) => checked.has(file.path)).length;
    const items = files
      .map(({ file, index }) => {
        const attributes = [
          index === current ? ' aria-current="page"' : "",
          checked.has(file.path) ? ' class="checked"' : "",
        ].join("");
        return `<li><a href="/files/${index}"${attributes}>${escapeHtml(file.path)}</a></li>`;
      })
      .join("");
    return `<h2>${PRIORITY_LABEL[priority]} <span>${done}/${files.length}</span></h2>\n<ul>${items}</ul>`;
  }).join("\n");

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

// Colors follow the system's light or dark mode; no switch, no script.
const STYLE = `
:root{--bg:#fff;--fg:#1f2328;--muted:#59636e;--border:#d0d7de;--panel:#f6f8fa;--link:#0969da;--current:#ddf4ff;--ok:#1a7f37;--passed:#dafbe1;
--add:#e6ffec;--del:#ffebe9;--hunk:#ddf4ff;--keyword:#cf222e;--string:#0a3069;--number:#0550ae;--title:#8250df}
@media (prefers-color-scheme:dark){:root{--bg:#0d1117;--fg:#e6edf3;--muted:#9198a1;--border:#3d444d;--panel:#151b23;--link:#4493f8;--current:#1f3a5f;--ok:#3fb950;--passed:#1b3a26;
--add:#12261e;--del:#2d1517;--hunk:#162a45;--keyword:#ff7b72;--string:#a5d6ff;--number:#79c0ff;--title:#d2a8ff}}
body{margin:0;font:14px/1.5 system-ui,sans-serif;color:var(--fg);background:var(--bg);display:grid;grid-template-columns:280px 1fr 320px;height:100vh}
a{color:var(--link)}button{font:inherit}
nav,main,aside{overflow:auto;padding:12px 16px}nav{border-right:1px solid var(--border);background:var(--panel)}aside{border-left:1px solid var(--border)}
h1{font-size:15px;margin:0 0 8px}h2{font-size:13px;margin:16px 0 4px;text-transform:uppercase;color:var(--muted)}h2 span{float:right}
ul{list-style:none;padding:0;margin:0}nav li a{display:block;padding:2px 4px;color:var(--fg);text-decoration:none;word-break:break-all;border-radius:4px}
nav a[aria-current]{background:var(--current)}nav a.checked::before{content:"✓ ";color:var(--ok)}aside li{margin:2px 0}
header{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:8px}header a[aria-current]{font-weight:bold;color:var(--fg)}
.passed{background:var(--passed);padding:6px 8px;border-radius:6px}
table.code{border-collapse:collapse;width:100%;font:12px/1.45 ui-monospace,monospace}td{padding:0 8px;vertical-align:top}
td:not(:last-child){color:var(--muted);text-align:right;user-select:none;width:1%}td code{white-space:pre-wrap;word-break:break-all}
tr.add{background:var(--add)}tr.del{background:var(--del)}tr.hunk td{background:var(--hunk);color:var(--muted);text-align:left}
.hljs-keyword,.hljs-meta,.hljs-selector-tag{color:var(--keyword)}.hljs-string,.hljs-regexp{color:var(--string)}.hljs-comment{color:var(--muted);font-style:italic}
.hljs-number,.hljs-literal,.hljs-attr,.hljs-variable,.hljs-built_in{color:var(--number)}.hljs-title,.hljs-type,.hljs-section{color:var(--title)}
`;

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

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="color-scheme" content="light dark"><title>#${report.pr} ${escapeHtml(file.path)}</title><style>${STYLE}</style></head>
<body>
<nav><h1><a href="${escapeHtml(report.url)}">#${report.pr}</a> ${escapeHtml(report.title)}</h1>
${state.passed ? '<p class="passed"><code>human-review</code> set</p>' : ""}${renderIndex(report, index, state.checked)}</nav>
<main><header><strong>${escapeHtml(file.path)}</strong> <span>${file.status}</span> ${viewLink("diff", "Diff")} ${viewLink("full", "Full file")}
<form method="post" action="/files/${index}/check"><button>${isChecked ? "Reviewed (undo)" : "Mark as reviewed"}</button></form> ${next}</header>
${code}</main>
<aside>${renderNotes(file)}</aside>
</body></html>
`;
};
