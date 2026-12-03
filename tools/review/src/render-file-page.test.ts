import { describe, expect, it } from "vitest";
import { EMPTY_CHECK_STATE } from "./check-state.ts";
import { renderFilePage } from "./render-file-page.ts";
import { reportFixture } from "./report-fixture.ts";

const report = reportFixture();
const text = (html: string) => html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ");

describe("renderFilePage", () => {
  it("lists files by priority with progress, marking the current and checked ones", () => {
    const html = renderFilePage({
      report,
      index: 1,
      view: "diff",
      state: { checked: new Set(["src/send-survey.ts"]), passed: false },
    });

    expect(text(html)).toMatch(/Must 1\/1 .*Should 0\/1 .*Optional 0\/2/);
    expect(html).toMatch(/<a href="\/files\/0" class="checked">[^<]*src\/send-survey\.ts/);
    expect(html).toMatch(/<a href="\/files\/1" aria-current="page">[^<]*src\/clock\.ts/);
  });

  it("shows the diff with line numbers and highlighting from the full files", () => {
    const html = renderFilePage({ report, index: 0, view: "diff", state: EMPTY_CHECK_STATE });

    expect(html).toContain("@@ -1,3 +1,4 @@");
    expect(html).toMatch(/<tr class="del"><td>1<\/td><td><\/td><td>.*hljs-number">1</);
    expect(html).toMatch(/<tr class="add"><td><\/td><td>1<\/td><td>.*hljs-number">2</);
    // The comment spans two lines: both keep the comment highlighting.
    expect(html).toContain('<span class="hljs-comment">two */</span>');
  });

  it("shows the full file at head, or at base when it was deleted", () => {
    const full = renderFilePage({ report, index: 0, view: "full", state: EMPTY_CHECK_STATE });
    const deleted = renderFilePage({ report, index: 3, view: "full", state: EMPTY_CHECK_STATE });

    expect(text(full)).toContain("4 const b = 3;");
    expect(full).not.toContain("@@ -1,3 +1,4 @@");
    expect(text(deleted)).toContain("1 export const old = 1;");
  });

  it("links the diff and full file views", () => {
    const html = renderFilePage({ report, index: 0, view: "diff", state: EMPTY_CHECK_STATE });

    expect(html).toContain('href="/files/0?view=full"');
    expect(html).toContain('href="/files/0?view=diff" aria-current="page"');
  });

  it("shows the explanation escaped, the plan decision and the tests", () => {
    const html = renderFilePage({ report, index: 0, view: "diff", state: EMPTY_CHECK_STATE });

    expect(html).toContain("The use case: &lt;sends&gt; one email.");
    expect(html).toContain("One email per survey.");
    expect(html).toContain("src/send-survey.test.ts");
    expect(html).toContain("sendSurvey › sends one email");
  });

  it("says when a file has no notes or tests", () => {
    const html = renderFilePage({ report, index: 2, view: "diff", state: EMPTY_CHECK_STATE });

    expect(html).toContain("No notes for this file.");
    expect(html).toContain("No tests found.");
  });

  it("posts the check, and offers to undo it once checked", () => {
    const unchecked = renderFilePage({ report, index: 0, view: "diff", state: EMPTY_CHECK_STATE });
    const checked = renderFilePage({
      report,
      index: 0,
      view: "diff",
      state: { checked: new Set(["src/send-survey.ts"]), passed: false },
    });

    expect(unchecked).toContain('<form method="post" action="/files/0/check">');
    expect(unchecked).toContain("Mark as reviewed");
    expect(checked).toContain("Reviewed (undo)");
  });

  it("follows the system's light or dark mode", () => {
    const html = renderFilePage({ report, index: 0, view: "diff", state: EMPTY_CHECK_STATE });

    expect(html).toContain('<meta name="color-scheme" content="light dark">');
    expect(html).toMatch(/@media \(prefers-color-scheme: ?dark\)\{:root\{[^}]*--bg:/);
  });

  it("says when human-review is set", () => {
    const pending = renderFilePage({ report, index: 0, view: "diff", state: EMPTY_CHECK_STATE });
    const passed = renderFilePage({
      report,
      index: 0,
      view: "diff",
      state: { checked: new Set(), passed: true },
    });

    expect(text(pending)).not.toContain("human-review set");
    expect(text(passed)).toContain("human-review set");
  });

  it("escapes the PR title and links the PR", () => {
    const html = renderFilePage({
      report: reportFixture({ title: "<script>x</script>" }),
      index: 0,
      view: "diff",
      state: EMPTY_CHECK_STATE,
    });

    expect(html).not.toContain("<script>");
    expect(html).toContain('href="https://github.com/nukiro/fenix/pull/42"');
  });

  it("doesn't preview binary files", () => {
    const binary = reportFixture({
      files: [
        { path: "logo.png", status: "modified", binary: true, priority: "optional", hunks: [] },
      ],
    });

    expect(
      renderFilePage({ report: binary, index: 0, view: "diff", state: EMPTY_CHECK_STATE }),
    ).toContain("Binary file: no preview.");
  });
});
