import type { CheckState } from "./check-state.ts";
import { escapeHtml } from "./escape-html.ts";
import { fileKind } from "./file-kind.ts";
import { PRIORITIES, type Priority, type Report, type ReportFile } from "./report.ts";

export type RenderLayoutInput = {
  readonly report: Report;
  readonly state: CheckState;
  /** Index of the file shown; absent on the home page. */
  readonly current?: number;
  readonly main: string;
  readonly aside?: string;
};

const PRIORITY_LABEL: Readonly<Record<Priority, string>> = {
  must: "Must",
  should: "Should",
  optional: "Optional",
};

const splitPath = (path: string): { dir: string; name: string } => {
  const slash = path.lastIndexOf("/");
  return slash === -1
    ? { dir: "./", name: path }
    : { dir: path.slice(0, slash + 1), name: path.slice(slash + 1) };
};

const renderFile = (
  file: ReportFile,
  index: number,
  current: number | undefined,
  checked: boolean,
) => {
  const kind = fileKind(file.path);
  const attributes = [
    ` class="file${checked ? " checked" : ""}"`,
    index === current ? ' aria-current="page"' : "",
  ].join("");
  const badge = kind ? ` <span class="badge ${kind}">${kind}</span>` : "";
  return `<li><a href="/files/${index}"${attributes}><span class="mark">${checked ? "✓" : "○"}</span> ${escapeHtml(splitPath(file.path).name)}${badge}</a></li>`;
};

/** Files grouped by folder in reading order: the folder once, then its file names. */
const renderFiles = (
  files: readonly { file: ReportFile; index: number }[],
  current: number | undefined,
  checked: ReadonlySet<string>,
): string => {
  const byDir = new Map<string, { file: ReportFile; index: number }[]>();
  for (const entry of files) {
    const { dir } = splitPath(entry.file.path);
    byDir.set(dir, [...(byDir.get(dir) ?? []), entry]);
  }
  return [...byDir]
    .map(
      ([dir, entries]) =>
        `<li class="dir">${escapeHtml(dir)}</li>${entries
          .map(({ file, index }) => renderFile(file, index, current, checked.has(file.path)))
          .join("")}`,
    )
    .join("");
};

const renderIndex = (report: Report, current: number | undefined, checked: ReadonlySet<string>) =>
  PRIORITIES.map((priority) => {
    const files = report.files
      .map((file, index) => ({ file, index }))
      .filter(({ file }) => file.priority === priority);
    if (files.length === 0) return "";
    const done = files.filter(({ file }) => checked.has(file.path)).length;
    // Optional files start folded; the viewer script restores what the reviewer left open.
    const open = priority !== "optional" || files.some(({ index }) => index === current);
    return `<details data-group="${priority}"${open ? " open" : ""}><summary>${PRIORITY_LABEL[priority]} <span>${done}/${files.length}</span></summary>
<ul>${renderFiles(files, current, checked)}</ul></details>`;
  }).join("\n");

// Colors follow the system's light or dark mode. The index width is set by the viewer script.
const STYLE = `
:root{--bg:#fff;--fg:#1f2328;--muted:#59636e;--border:#d0d7de;--panel:#f6f8fa;--link:#0969da;--current:#ddf4ff;--ok:#1a7f37;--passed:#dafbe1;
--add:#e6ffec;--del:#ffebe9;--hunk:#ddf4ff;--keyword:#cf222e;--string:#0a3069;--number:#0550ae;--title:#8250df;--code:#ddf4ff;--test:#fff8c5;--docs:#fbefff;--warn:#fff8c5}
@media (prefers-color-scheme:dark){:root{--bg:#0d1117;--fg:#e6edf3;--muted:#9198a1;--border:#3d444d;--panel:#151b23;--link:#4493f8;--current:#1f3a5f;--ok:#3fb950;--passed:#1b3a26;
--add:#12261e;--del:#2d1517;--hunk:#162a45;--keyword:#ff7b72;--string:#a5d6ff;--number:#79c0ff;--title:#d2a8ff;--code:#162a45;--test:#3a2e0b;--docs:#2f1c3a;--warn:#3a2e0b}}
body{margin:0;font:14px/1.5 system-ui,sans-serif;color:var(--fg);background:var(--bg);display:grid;grid-template-columns:var(--nav-width,300px) 5px 1fr 5px var(--aside-width,320px);height:100vh}
body.wide{grid-template-columns:var(--nav-width,300px) 5px 1fr}
a{color:var(--link)}button{font:inherit;cursor:pointer}
nav,main,aside{overflow:auto;padding:12px 16px}nav{background:var(--panel)}
.resizer{cursor:col-resize;background:var(--border);opacity:.6}.resizer:hover,.resizer.dragging{background:var(--link);opacity:1}
h1{font-size:15px;margin:0 0 8px}h2{font-size:13px;margin:16px 0 4px;text-transform:uppercase;color:var(--muted)}
summary{font-size:13px;font-weight:600;margin:12px 0 4px;text-transform:uppercase;color:var(--muted);cursor:pointer}summary span{float:right}
ul{list-style:none;padding:0;margin:0}li.dir{color:var(--muted);font:12px ui-monospace,monospace;margin:6px 0 2px;word-break:break-all}
nav h1 a{color:var(--fg);text-decoration:none}nav h1 a:hover{text-decoration:underline}.pr-link{margin:0 0 8px;font-size:13px}nav a.file{display:block;padding:2px 4px 2px 12px;color:var(--fg);text-decoration:none;word-break:break-all;border-radius:4px}
nav a[aria-current]{background:var(--current)}.mark{color:var(--muted)}a.checked .mark{color:var(--ok);font-weight:bold}
.badge{font-size:11px;padding:0 6px;border-radius:10px;border:1px solid var(--border);color:var(--fg);margin-left:4px}
.badge.code{background:var(--code)}.badge.test{background:var(--test)}.badge.docs{background:var(--docs)}
header{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:8px}header a[aria-current]{font-weight:bold;color:var(--fg)}
button.reviewed{background:var(--passed);color:var(--ok);border:1px solid var(--ok);border-radius:6px}
.passed{background:var(--passed);padding:6px 8px;border-radius:6px}
.outside{background:var(--warn);padding:8px 16px;border-radius:6px}main li{margin:4px 0}main ul{list-style:disc;padding-left:20px}
tr.thread td,tr.comment-form td{padding:6px 12px;background:var(--panel);text-align:left;color:var(--fg);font:14px/1.5 system-ui,sans-serif}.comment{border:1px solid var(--border);border-radius:6px;padding:6px 10px;margin:4px 0;background:var(--bg)}.comment p{margin:4px 0 0;white-space:pre-wrap}.badge.pending{background:var(--warn)}textarea{width:100%;min-height:80px;font:inherit;box-sizing:border-box}td a[id]{color:inherit;text-decoration:none}td a[id]:hover{color:var(--link);text-decoration:underline}
h3{font-size:13px;margin:10px 0 2px;font-family:ui-monospace,monospace;word-break:break-all}ul.tests{list-style:"- ";padding-left:20px}ul.tests li{margin:2px 0}ul.tests li::marker{color:var(--muted)}
table.code{border-collapse:collapse;width:100%;font:12px/1.45 ui-monospace,monospace}td{padding:0 8px;vertical-align:top}
td:not(:last-child){color:var(--muted);text-align:right;user-select:none;width:1%}td code{white-space:pre-wrap;word-break:break-all}
tr.add{background:var(--add)}tr.del{background:var(--del)}tr.hunk td{background:var(--hunk);color:var(--muted);text-align:left}
.hljs-keyword,.hljs-meta,.hljs-selector-tag{color:var(--keyword)}.hljs-string,.hljs-regexp{color:var(--string)}.hljs-comment{color:var(--muted);font-style:italic}
.hljs-number,.hljs-literal,.hljs-attr,.hljs-variable,.hljs-built_in{color:var(--number)}.hljs-title,.hljs-type,.hljs-section{color:var(--title)}
`;

/** A handle the viewer script drags to resize the panel next to it. */
const resizer = (panel: "nav" | "aside", label: string) =>
  `<div class="resizer" data-panel="${panel}" role="separator" aria-orientation="vertical" aria-label="${label}" tabindex="0"></div>`;

/** The page shell every view shares: the index and notes, each with a resize handle, around the content. */
export const renderLayout = ({ report, state, current, main, aside }: RenderLayoutInput) => {
  // The PR title leads home; on the home page itself it's the current page.
  const home = `<a href="/"${current === undefined ? ' aria-current="page"' : ""}>${escapeHtml(report.title)}</a>`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="color-scheme" content="light dark"><title>Review - ${report.pr}</title><style>${STYLE}</style>
<script src="/assets/viewer.js" defer></script></head>
<body${aside === undefined ? ' class="wide"' : ""}>
<nav><h1>${home}</h1>
<p class="pr-link"><a href="${escapeHtml(report.url)}">Link to the PR #${report.pr}</a></p>
${state.passed ? '<p class="passed"><code>human-review</code> set</p>' : ""}
${renderIndex(report, current, state.checked)}</nav>
${resizer("nav", "Resize the index")}
<main>${main}</main>${aside === undefined ? "" : `\n${resizer("aside", "Resize the notes")}\n<aside>${aside}</aside>`}
</body></html>
`;
};
