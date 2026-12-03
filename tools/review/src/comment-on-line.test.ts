import { describe, expect, it } from "vitest";
import { commentOnLine } from "./comment-on-line.ts";
import type { NewLineComment, PullRequestComments } from "./ports/pull-request-comments.ts";
import { reportFixture } from "./report-fixture.ts";

// Fixture src/send-survey.ts: old line 1 deleted, new lines 1 and 4 added, lines 2-3 context.
const report = reportFixture();

const fakeComments = () => {
  const added: { pr: number; head: string; comment: NewLineComment }[] = [];
  const comments: PullRequestComments = {
    list: async () => [],
    add: async (pr, head, comment) => {
      added.push({ pr, head, comment });
    },
  };
  return { comments, added };
};

const input = {
  report,
  path: "src/send-survey.ts",
  side: "RIGHT" as const,
  line: 4,
  body: "Why 3?",
};

describe("commentOnLine", () => {
  it("adds the comment to the PR's head", async () => {
    const { comments, added } = fakeComments();

    expect(await commentOnLine({ comments }, input)).toEqual({ ok: true });
    expect(added).toEqual([
      {
        pr: 42,
        head: "head-sha",
        comment: { path: "src/send-survey.ts", side: "RIGHT", line: 4, body: "Why 3?" },
      },
    ]);
  });

  it.each([
    ["a deleted line on the left", "LEFT", 1],
    ["a context line on the left", "LEFT", 3],
    ["a context line on the right", "RIGHT", 2],
  ] as const)("accepts %s", async (_case, side, line) => {
    const { comments } = fakeComments();

    expect(await commentOnLine({ comments }, { ...input, side, line })).toEqual({ ok: true });
  });

  it("trims the body and rejects an empty one", async () => {
    const { comments, added } = fakeComments();

    expect(await commentOnLine({ comments }, { ...input, body: "  \n " })).toEqual({
      ok: false,
      error: "empty",
    });
    await commentOnLine({ comments }, { ...input, body: "  ok \n" });
    expect(added[0]?.comment.body).toBe("ok");
  });

  it.each([
    ["a line outside the diff", "src/send-survey.ts", "RIGHT", 9],
    ["an added line on the left", "src/send-survey.ts", "LEFT", 4],
    ["a file not in the report", "src/nope.ts", "RIGHT", 1],
  ] as const)("rejects %s", async (_case, path, side, line) => {
    const { comments, added } = fakeComments();

    expect(await commentOnLine({ comments }, { ...input, path, side, line })).toEqual({
      ok: false,
      error: "not-in-diff",
    });
    expect(added).toEqual([]);
  });
});
