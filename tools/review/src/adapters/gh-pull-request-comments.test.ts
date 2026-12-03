import { describe, expect, it } from "vitest";
import type { CommandResult, CommandRunner } from "../ports/command-runner.ts";
import { GhPullRequestComments } from "./gh-pull-request-comments.ts";

/** Answers each gh call with the next result, recording the calls. */
const scriptedRunner = (...results: CommandResult[]): CommandRunner & { calls: string[][] } => {
  const calls: string[][] = [];
  return {
    calls,
    run: async (command, args) => {
      calls.push([command, ...args]);
      const result = results.shift();
      if (!result) throw new Error("Unexpected gh call");
      return result;
    },
  };
};

const ok = (data: unknown): CommandResult => ({
  exitCode: 0,
  stdout: JSON.stringify({ data }),
  stderr: "",
});

const field = (call: string[] | undefined, name: string) => {
  const index = call?.findIndex((arg) => arg.startsWith(`${name}=`)) ?? -1;
  return index === -1 ? undefined : call?.[index]?.slice(name.length + 1);
};

describe("GhPullRequestComments", () => {
  it("lists the comments of current threads, skipping outdated ones", async () => {
    const runner = scriptedRunner(
      ok({
        repository: {
          pullRequest: {
            reviewThreads: {
              nodes: [
                {
                  path: "src/a.ts",
                  line: 12,
                  diffSide: "RIGHT",
                  isOutdated: false,
                  comments: {
                    nodes: [
                      { body: "Why?", author: { login: "nukiro" }, state: "SUBMITTED" },
                      { body: "Fixed.", author: null, state: "PENDING" },
                    ],
                  },
                },
                {
                  path: "src/a.ts",
                  line: null,
                  diffSide: "RIGHT",
                  isOutdated: true,
                  comments: {
                    nodes: [{ body: "Old", author: { login: "x" }, state: "SUBMITTED" }],
                  },
                },
              ],
            },
          },
        },
      }),
    );

    expect(await new GhPullRequestComments(runner).list(42)).toEqual([
      { path: "src/a.ts", side: "RIGHT", line: 12, body: "Why?", author: "nukiro", pending: false },
      { path: "src/a.ts", side: "RIGHT", line: 12, body: "Fixed.", author: "ghost", pending: true },
    ]);
    expect(runner.calls[0]?.slice(0, 3)).toEqual(["gh", "api", "graphql"]);
    expect(field(runner.calls[0], "pr")).toBe("42");
    // gh fills in {owner} and {repo} only in -F fields.
    expect(runner.calls[0]?.join(" ")).toContain("-F owner={owner} -F name={repo}");
  });

  it("adds a thread to the reviewer's pending review when there is one", async () => {
    const runner = scriptedRunner(
      ok({
        repository: {
          pullRequest: {
            id: "PR_1",
            reviews: {
              nodes: [
                { id: "OTHER", viewerDidAuthor: false },
                { id: "REV_1", viewerDidAuthor: true },
              ],
            },
          },
        },
      }),
      ok({ addPullRequestReviewThread: { thread: { id: "T_1" } } }),
    );

    await new GhPullRequestComments(runner).add(42, "head-sha", {
      path: "src/a.ts",
      side: "LEFT",
      line: 3,
      body: "Why?",
    });

    expect(runner.calls).toHaveLength(2);
    expect(runner.calls[0]?.join(" ")).toContain("-F owner={owner} -F name={repo}");
    const thread = runner.calls[1];
    expect(thread?.join(" ")).toContain("addPullRequestReviewThread");
    expect([
      field(thread, "review"),
      field(thread, "path"),
      field(thread, "line"),
      field(thread, "side"),
      field(thread, "body"),
    ]).toEqual(["REV_1", "src/a.ts", "3", "LEFT", "Why?"]);
  });

  it("starts a pending review on the head first when there is none", async () => {
    const runner = scriptedRunner(
      ok({ repository: { pullRequest: { id: "PR_1", reviews: { nodes: [] } } } }),
      ok({ addPullRequestReview: { pullRequestReview: { id: "REV_NEW" } } }),
      ok({ addPullRequestReviewThread: { thread: { id: "T_1" } } }),
    );

    await new GhPullRequestComments(runner).add(42, "head-sha", {
      path: "src/a.ts",
      side: "RIGHT",
      line: 1,
      body: "x",
    });

    const start = runner.calls[1];
    expect(start?.join(" ")).toContain("addPullRequestReview(");
    expect([field(start, "pullRequest"), field(start, "commit")]).toEqual(["PR_1", "head-sha"]);
    expect(field(runner.calls[2], "review")).toBe("REV_NEW");
  });

  it("throws when gh fails", async () => {
    const runner = scriptedRunner({ exitCode: 1, stdout: "", stderr: "HTTP 401" });

    await expect(new GhPullRequestComments(runner).list(42)).rejects.toThrow(/HTTP 401/);
  });

  it("throws when GitHub answers something unexpected", async () => {
    const runner = scriptedRunner(ok({ repository: null }));

    await expect(new GhPullRequestComments(runner).list(42)).rejects.toThrow(/unexpected/);
  });
});
