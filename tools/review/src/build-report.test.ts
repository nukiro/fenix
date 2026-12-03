import { describe, expect, it } from "vitest";
import { buildReport } from "./build-report.ts";
import type { GitRepository } from "./ports/git-repository.ts";
import type { PullRequestInfo, PullRequests } from "./ports/pull-requests.ts";
import type { Notes } from "./report.ts";

const pullRequest: PullRequestInfo = {
  number: 42,
  title: "Send surveys",
  url: "https://github.com/nukiro/fenix/pull/42",
  baseRefName: "main",
  headRefOid: "head-sha",
};

const fakePullRequests = (): PullRequests => ({ view: async () => pullRequest });

/** In-memory git: files keyed by `<ref>:<path>`. */
const fakeGit = (
  diff: string,
  files: Record<string, string>,
): GitRepository & {
  mergeBaseCalls: [string, string][];
} => {
  const mergeBaseCalls: [string, string][] = [];
  return {
    mergeBaseCalls,
    mergeBase: async (a, b) => {
      mergeBaseCalls.push([a, b]);
      return "base-sha";
    },
    diff: async (base, head) => (base === "base-sha" && head === "head-sha" ? diff : ""),
    show: async (ref, path) => files[`${ref}:${path}`],
  };
};

const modified = (path: string) =>
  [
    `diff --git a/${path} b/${path}`,
    `--- a/${path}`,
    `+++ b/${path}`,
    "@@ -1 +1 @@",
    "-a",
    "+b",
  ].join("\n");

const DIFF = [
  modified("src/send-survey.ts"),
  modified("src/send-survey.test.ts"),
  modified("package.json"),
  "diff --git a/src/clock.ts b/src/clock.ts",
  "new file mode 100644",
  "--- /dev/null",
  "+++ b/src/clock.ts",
  "@@ -0,0 +1 @@",
  "+b",
  "diff --git a/src/old.ts b/src/old.ts",
  "deleted file mode 100644",
  "--- a/src/old.ts",
  "+++ /dev/null",
  "@@ -1 +0,0 @@",
  "-a",
  "",
].join("\n");

const FILES = {
  "base-sha:src/send-survey.ts": "a",
  "head-sha:src/send-survey.ts": "b",
  "base-sha:src/send-survey.test.ts": "a",
  "head-sha:src/send-survey.test.ts": 'describe("sendSurvey", () => { it("sends", () => {}); });',
  "base-sha:package.json": "a",
  "head-sha:package.json": "b",
  "head-sha:src/clock.ts": "b",
  "base-sha:src/old.ts": "a",
};

const notes: Notes = {
  files: [
    { path: "package.json", priority: "optional", explanation: "Adds a script." },
    { path: "src/send-survey.test.ts", priority: "must", explanation: "The use cases." },
    {
      path: "src/send-survey.ts",
      priority: "must",
      purpose: "The send survey use case.",
      explanation: "The use case.",
      decision: "One email per survey.",
    },
    { path: "src/clock.ts", priority: "should", explanation: "New port." },
  ],
};

describe("buildReport", () => {
  it("builds the report from the pull request, git and the notes", async () => {
    const git = fakeGit(DIFF, FILES);

    const result = await buildReport({ git, pullRequests: fakePullRequests() }, { pr: 42, notes });

    expect(git.mergeBaseCalls).toEqual([["origin/main", "head-sha"]]);
    if (!result.ok) throw new Error(result.error);
    expect(result.report).toMatchObject({
      pr: 42,
      title: "Send surveys",
      url: "https://github.com/nukiro/fenix/pull/42",
      base: "base-sha",
      head: "head-sha",
    });
    const sendSurvey = result.report.files.find((file) => file.path === "src/send-survey.ts");
    expect(sendSurvey).toMatchObject({
      status: "modified",
      priority: "must",
      purpose: "The send survey use case.",
      explanation: "The use case.",
      decision: "One email per survey.",
      before: "a",
      after: "b",
      tests: { path: "src/send-survey.test.ts", names: ["sendSurvey › sends"] },
    });
  });

  it("orders files by priority, then by the notes, then unnoted files as optional", async () => {
    const result = await buildReport(
      { git: fakeGit(DIFF, FILES), pullRequests: fakePullRequests() },
      { pr: 42, notes },
    );

    if (!result.ok) throw new Error(result.error);
    expect(result.report.files.map((file) => [file.path, file.priority])).toEqual([
      ["src/send-survey.test.ts", "must"],
      ["src/send-survey.ts", "must"],
      ["src/clock.ts", "should"],
      ["package.json", "optional"],
      ["src/old.ts", "optional"],
    ]);
  });

  it("shows a test file's own tests, and no tests for files without a sibling test", async () => {
    const result = await buildReport(
      { git: fakeGit(DIFF, FILES), pullRequests: fakePullRequests() },
      { pr: 42, notes },
    );

    if (!result.ok) throw new Error(result.error);
    const byPath = new Map(result.report.files.map((file) => [file.path, file]));
    expect(byPath.get("src/send-survey.test.ts")?.tests).toEqual({
      path: "src/send-survey.test.ts",
      names: ["sendSurvey › sends"],
    });
    expect(byPath.get("src/clock.ts")?.tests).toBeUndefined();
    expect(byPath.get("package.json")?.tests).toBeUndefined();
  });

  it("keeps only the side that exists for added and deleted files", async () => {
    const result = await buildReport(
      { git: fakeGit(DIFF, FILES), pullRequests: fakePullRequests() },
      { pr: 42, notes },
    );

    if (!result.ok) throw new Error(result.error);
    const byPath = new Map(result.report.files.map((file) => [file.path, file]));
    expect(byPath.get("src/clock.ts")).toMatchObject({ after: "b" });
    expect(byPath.get("src/clock.ts")).not.toHaveProperty("before");
    expect(byPath.get("src/old.ts")).toMatchObject({ before: "a" });
    expect(byPath.get("src/old.ts")).not.toHaveProperty("after");
  });

  it("rejects a note for a file that isn't in the diff", async () => {
    const stale: Notes = {
      files: [{ path: "src/gone.ts", priority: "must", explanation: "Old." }],
    };

    const result = await buildReport(
      { git: fakeGit(DIFF, FILES), pullRequests: fakePullRequests() },
      { pr: 42, notes: stale },
    );

    expect(result).toEqual({
      ok: false,
      error: "Note for src/gone.ts, which isn't in the PR's diff.",
    });
  });

  it("copies the overview into the report", async () => {
    const overview = {
      startHere: [{ path: "src/send-survey.ts", why: "The use case." }],
      flow: "flowchart LR\n  A --> B",
      decisionsOutsidePlan: [],
      layers: [{ name: "Use cases", look: "One email per survey." }],
    };

    const result = await buildReport(
      { git: fakeGit(DIFF, FILES), pullRequests: fakePullRequests() },
      { pr: 42, notes: { ...notes, overview } },
    );

    if (!result.ok) throw new Error(result.error);
    expect(result.report.overview).toEqual(overview);
  });

  it("has no overview when the notes have none", async () => {
    const result = await buildReport(
      { git: fakeGit(DIFF, FILES), pullRequests: fakePullRequests() },
      { pr: 42, notes },
    );

    if (!result.ok) throw new Error(result.error);
    expect(result.report).not.toHaveProperty("overview");
  });

  it("rejects a start here file that isn't in the diff", async () => {
    const overview = {
      startHere: [{ path: "src/gone.ts", why: "Old." }],
      decisionsOutsidePlan: [],
      layers: [],
    };

    const result = await buildReport(
      { git: fakeGit(DIFF, FILES), pullRequests: fakePullRequests() },
      { pr: 42, notes: { ...notes, overview } },
    );

    expect(result).toEqual({
      ok: false,
      error: "Start here lists src/gone.ts, which isn't in the PR's diff.",
    });
  });
});
