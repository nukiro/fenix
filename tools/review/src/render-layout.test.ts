import { describe, expect, it } from "vitest";
import { EMPTY_CHECK_STATE } from "./check-state.ts";
import { renderLayout } from "./render-layout.ts";
import { reportFixture } from "./report-fixture.ts";

// Fixture: must src/send-survey.ts (0), should src/clock.ts (1), optional package.json (2) and src/old.ts (3).
const report = reportFixture();
const text = (html: string) => html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ");
const layout = (options: { current?: number; checked?: string[]; passed?: boolean } = {}) =>
  renderLayout({
    report,
    state: { checked: new Set(options.checked ?? []), passed: options.passed ?? false },
    ...(options.current !== undefined && { current: options.current }),
    main: "<p>main</p>",
    aside: "<p>aside</p>",
  });

describe("renderLayout", () => {
  it("groups files by priority with progress", () => {
    expect(text(layout({ checked: ["src/send-survey.ts"] }))).toMatch(
      /Must 1\/1 .*Should 0\/1 .*Optional 0\/2/,
    );
  });

  it("groups files by folder, showing the folder once and then the file names", () => {
    const html = layout();
    const optional = html.slice(html.indexOf('data-group="optional"'));

    expect(optional).toMatch(
      /<li class="dir">\.\/<\/li><li>.*package\.json.*<li class="dir">src\/<\/li><li>.*old\.ts/,
    );
    expect(html).not.toContain(">src/send-survey.ts");
  });

  it("marks reviewed files with a check and pending ones with a circle", () => {
    const html = layout({ checked: ["src/send-survey.ts"] });

    expect(html).toContain(
      '<a href="/files/0" class="file checked"><span class="mark">✓</span> send-survey.ts',
    );
    expect(html).toContain('<a href="/files/1" class="file"><span class="mark">○</span> clock.ts');
  });

  it("marks the current file and opens its group", () => {
    const html = layout({ current: 3 });

    expect(html).toContain('<a href="/files/3" class="file" aria-current="page">');
    expect(html).toContain('<details data-group="optional" open>');
  });

  it("opens must and should, and folds optional, by default", () => {
    const html = layout();

    expect(html).toContain('<details data-group="must" open>');
    expect(html).toContain('<details data-group="should" open>');
    expect(html).toContain('<details data-group="optional">');
  });

  it("tags each file with its kind", () => {
    const html = layout();

    expect(html).toMatch(/send-survey\.ts <span class="badge code">code<\/span>/);
    expect(html).toMatch(/package\.json<\/a>/);
  });

  it("titles every page Review - <pr>", () => {
    expect(layout()).toContain("<title>Review - 42</title>");
    expect(layout({ current: 0 })).toContain("<title>Review - 42</title>");
  });

  it("heads the index with the PR title linking home, then a link to the PR", () => {
    const html = layout({ current: 0 });

    expect(html).toContain(
      '<h1><a href="/">Send surveys</a></h1>\n<p class="pr-link"><a href="https://github.com/nukiro/fenix/pull/42">Link to the PR #42</a></p>',
    );
    expect(html).not.toContain(">Home</a>");
  });

  it("marks the title as current on the home page", () => {
    expect(layout()).toContain('<h1><a href="/" aria-current="page">Send surveys</a></h1>');
  });

  it("has a resizable index and notes panel, the viewer script and the page content", () => {
    const html = layout();

    expect(html).toContain(
      '</nav>\n<div class="resizer" data-panel="nav" role="separator" aria-orientation="vertical" aria-label="Resize the index" tabindex="0"></div>\n<main><p>main</p></main>',
    );
    expect(html).toContain(
      '</main>\n<div class="resizer" data-panel="aside" role="separator" aria-orientation="vertical" aria-label="Resize the notes" tabindex="0"></div>\n<aside><p>aside</p></aside>',
    );
    expect(html).toContain('<script src="/assets/viewer.js" defer></script>');
  });

  it("has no notes panel or its handle when there are no notes", () => {
    const html = renderLayout({ report, state: EMPTY_CHECK_STATE, main: "" });

    expect(html).not.toContain('data-panel="aside"');
    expect(html).not.toContain("<aside>");
  });

  it("says when human-review is set", () => {
    expect(text(layout())).not.toContain("human-review set");
    expect(text(layout({ passed: true }))).toContain("human-review set");
  });

  it("escapes the PR title", () => {
    const html = renderLayout({
      report: reportFixture({ title: "<script>x</script>" }),
      state: EMPTY_CHECK_STATE,
      main: "",
    });

    expect(html).not.toContain("<script>x");
  });
});
