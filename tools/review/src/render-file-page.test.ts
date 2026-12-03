import { describe, expect, it } from "vitest";
import { EMPTY_CHECK_STATE } from "./check-state.ts";
import type { LineComment } from "./ports/pull-request-comments.ts";
import { renderFilePage } from "./render-file-page.ts";
import { reportFixture } from "./report-fixture.ts";

const report = reportFixture();
const text = (html: string) => html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ");

describe("renderFilePage", () => {
  it("shows the index with the file as current", () => {
    const html = renderFilePage({ report, index: 1, view: "diff", state: EMPTY_CHECK_STATE });

    expect(html).toContain('<a href="/files/1" class="file" aria-current="page">');
  });

  it("shows the diff with line numbers and highlighting from the full files", () => {
    const html = renderFilePage({ report, index: 0, view: "diff", state: EMPTY_CHECK_STATE });

    expect(html).toContain("@@ -1,3 +1,4 @@");
    expect(html).toMatch(
      /<tr class="del"><td><a id="L-LEFT-1" href="\/files\/0\?comment=LEFT:1#L-LEFT-1">1<\/a><\/td><td><\/td><td>.*hljs-number">1</,
    );
    expect(html).toMatch(
      /<tr class="add"><td><\/td><td><a id="L-RIGHT-1" href="\/files\/0\?comment=RIGHT:1#L-RIGHT-1">1<\/a><\/td><td>.*hljs-number">2</,
    );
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

  it("shows the purpose first, then the explanation and the plan decision, escaped", () => {
    const html = renderFilePage({ report, index: 0, view: "diff", state: EMPTY_CHECK_STATE });

    expect(html).toMatch(
      /<h2>Purpose<\/h2><p>The send survey use case &amp; its &lt;rules&gt;\.<\/p><h2>Why it matters<\/h2><p>The use case: &lt;sends&gt; one email\.<\/p>/,
    );
    expect(html).toContain("One email per survey.");
  });

  it("groups the tests by their describe path, each test on its own line", () => {
    const html = renderFilePage({ report, index: 0, view: "diff", state: EMPTY_CHECK_STATE });

    expect(html).toContain("<p><code>src/send-survey.test.ts</code></p>");
    expect(html).toContain(
      '<h3>sendSurvey</h3><ul class="tests"><li>sends one email</li><li>skips opted-out people</li></ul>',
    );
    expect(html).toContain(
      '<h3>sendSurvey › when the event is unknown</h3><ul class="tests"><li>returns not found</li></ul>',
    );
    expect(html).toContain('<ul class="tests"><li>runs at the top level</li></ul>');
    expect(html).not.toContain("sendSurvey › sends one email");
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
    expect(checked).toContain('<button class="reviewed">✓ Reviewed (undo)</button>');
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

  describe("line comments", () => {
    const comments: LineComment[] = [
      {
        path: "src/send-survey.ts",
        side: "RIGHT",
        line: 2,
        body: "Why <this>?",
        author: "nukiro",
        pending: false,
      },
      {
        path: "src/send-survey.ts",
        side: "RIGHT",
        line: 2,
        body: "Agreed.",
        author: "ana",
        pending: true,
      },
      {
        path: "src/send-survey.ts",
        side: "LEFT",
        line: 1,
        body: "Was fine.",
        author: "ana",
        pending: false,
      },
      {
        path: "src/clock.ts",
        side: "RIGHT",
        line: 1,
        body: "Other file.",
        author: "ana",
        pending: false,
      },
    ];
    const page = (extra: { commentAt?: { side: "LEFT" | "RIGHT"; line: number } } = {}) =>
      renderFilePage({
        report,
        index: 0,
        view: "diff",
        state: EMPTY_CHECK_STATE,
        comments,
        ...extra,
      });

    it("shows the file's comments, escaped, under their line and side", () => {
      const html = page();

      expect(html).toMatch(
        /id="L-RIGHT-2".*?<\/tr>\n<tr class="thread"><td colspan="3"><div class="comment"><strong>nukiro<\/strong><p>Why &lt;this&gt;\?<\/p><\/div><div class="comment"><strong>ana<\/strong> <span class="badge pending">pending<\/span><p>Agreed\.<\/p><\/div><\/td><\/tr>/s,
      );
      expect(html).toMatch(/id="L-LEFT-1".*?<\/tr>\n<tr class="thread">.*?Was fine\./s);
      expect(html).not.toContain("Other file.");
    });

    it("shows a comment form under the chosen line", () => {
      const html = page({ commentAt: { side: "RIGHT", line: 4 } });

      expect(html).toMatch(
        /id="L-RIGHT-4".*?<\/tr>\n<tr class="comment-form"><td colspan="3"><form method="post" action="\/files\/0\/comments"><input type="hidden" name="side" value="RIGHT"><input type="hidden" name="line" value="4"><textarea name="body" required autofocus><\/textarea>/s,
      );
      expect(html).toContain("<button>Comment</button>");
      expect(html).toContain('<a href="/files/0#L-RIGHT-4">Cancel</a>');
    });

    it("has no form without a chosen line, and no comment links in the full file", () => {
      expect(page()).not.toContain('class="comment-form"');
      expect(
        renderFilePage({ report, index: 0, view: "full", state: EMPTY_CHECK_STATE, comments }),
      ).not.toContain("?comment=");
    });
  });
});
