import type { CheckState } from "./check-state.ts";
import { escapeHtml } from "./escape-html.ts";
import { renderLayout } from "./render-layout.ts";
import type { Overview, Report } from "./report.ts";

export type RenderHomePageInput = {
  readonly report: Report;
  readonly state: CheckState;
};

/** `https://github.com/o/r/pull/42` → `https://github.com/o/r/issues/73`. */
const issueUrl = (prUrl: string, issue: number): string =>
  prUrl.replace(/\/pull\/\d+$/, `/issues/${issue}`);

const renderSummary = (report: Report): string => {
  const count = (priority: string) =>
    report.files.filter((file) => file.priority === priority).length;
  return `<p>${report.files.length} files: ${count("must")} must, ${count("should")} should, ${count("optional")} optional.</p>`;
};

const renderOverview = (report: Report, overview: Overview): string => {
  const indexOf = new Map(report.files.map((file, index) => [file.path, index]));
  const decisions =
    overview.decisionsOutsidePlan.length === 0
      ? "<p>None.</p>"
      : `<ul>${overview.decisionsOutsidePlan
          .map(({ decision, why, issue }) => {
            const link =
              issue === undefined
                ? ""
                : ` (<a href="${escapeHtml(issueUrl(report.url, issue))}">#${issue}</a>)`;
            return `<li><strong>${escapeHtml(decision)}</strong> ${escapeHtml(why)}${link}</li>`;
          })
          .join("")}</ul>`;
  const startHere = `<ol>${overview.startHere
    .map(({ path, why }) => {
      const index = indexOf.get(path);
      const name =
        index === undefined
          ? escapeHtml(path)
          : `<a href="/files/${index}">${escapeHtml(path)}</a>`;
      return `<li>${name}: ${escapeHtml(why)}</li>`;
    })
    .join("")}</ol>`;
  // Mermaid reads the text content, so the escaped source is drawn as written.
  const flow =
    overview.flow === undefined
      ? ""
      : `<h2>Flow</h2>\n<pre class="mermaid">${escapeHtml(overview.flow)}</pre>`;
  const layers = `<ul>${overview.layers
    .map(({ name, look }) => `<li><strong>${escapeHtml(name)}</strong>: ${escapeHtml(look)}</li>`)
    .join("")}</ul>`;

  return `<section class="outside"><h2>Decisions outside the plan</h2>
${decisions}</section>
<h2>Start here</h2>
${startHere}
${flow}
<h2>By layer</h2>
${layers}`;
};

/** The PR at a glance: decisions outside the plan first, where a drift from the plan hides. */
export const renderHomePage = ({ report, state }: RenderHomePageInput): string => {
  const main = `<h1>${escapeHtml(report.title)}</h1>
${renderSummary(report)}
${report.overview ? renderOverview(report, report.overview) : "<p>No overview for this PR.</p>"}`;
  return renderLayout({ report, state, title: "Home", main });
};
