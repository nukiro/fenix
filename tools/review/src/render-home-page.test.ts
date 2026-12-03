import { describe, expect, it } from "vitest";
import { EMPTY_CHECK_STATE } from "./check-state.ts";
import { renderHomePage } from "./render-home-page.ts";
import type { Overview } from "./report.ts";
import { reportFixture } from "./report-fixture.ts";

const overview: Overview = {
  startHere: [
    { path: "src/send-survey.ts", why: "The use case: <start> here." },
    { path: "src/clock.ts", why: "The new port." },
  ],
  flow: "flowchart LR\n  A[POST /api/events] --> B[sendSurvey]",
  decisionsOutsidePlan: [
    { decision: "Strict CSP.", why: "No inline scripts.", issue: 73 },
    { decision: "Random port.", why: "Parallel sessions." },
  ],
  layers: [
    { name: "Use cases", look: "sendSurvey never calls SMTP directly." },
    { name: "Adapters", look: "Errors from SMTP are wrapped." },
  ],
};

const home = (value?: Overview) =>
  renderHomePage({
    report: reportFixture(value ? { overview: value } : {}),
    state: EMPTY_CHECK_STATE,
  });

describe("renderHomePage", () => {
  it("lists the files to start with, linked, in order, with why", () => {
    const html = home(overview);

    expect(html).toMatch(
      /<a href="\/files\/0">src\/send-survey\.ts<\/a>.*The use case: &lt;start&gt; here\..*<a href="\/files\/1">src\/clock\.ts<\/a>/s,
    );
  });

  it("puts the decisions outside the plan first, linking their sub-issue", () => {
    const html = home(overview);

    expect(html.indexOf("Decisions outside the plan")).toBeLessThan(html.indexOf("Start here"));
    expect(html).toContain('<a href="https://github.com/nukiro/fenix/issues/73">#73</a>');
    expect(html).toContain("Random port.");
  });

  it("says None. when there are no decisions outside the plan", () => {
    expect(home({ ...overview, decisionsOutsidePlan: [] })).toMatch(
      /Decisions outside the plan<\/h2>\s*<p>None\.<\/p>/,
    );
  });

  it("draws the flow with Mermaid from its escaped source", () => {
    expect(home(overview)).toContain(
      '<pre class="mermaid">flowchart LR\n  A[POST /api/events] --&gt; B[sendSurvey]</pre>',
    );
  });

  it("leaves the flow out when there is none", () => {
    const { flow: _flow, ...withoutFlow } = overview;

    expect(home(withoutFlow)).not.toContain('class="mermaid"');
  });

  it("lists what to look at per layer", () => {
    expect(home(overview)).toMatch(/Use cases.*sendSurvey never calls SMTP directly\./s);
  });

  it("says when the worker wrote no overview", () => {
    expect(home()).toContain("No overview for this PR.");
  });

  it("sums up the PR and marks home as current", () => {
    const html = home(overview);

    expect(html).toContain("4 files: 1 must, 1 should, 2 optional.");
    expect(html).toContain('<h1><a href="/" aria-current="page">Send surveys</a></h1>');
  });
});
