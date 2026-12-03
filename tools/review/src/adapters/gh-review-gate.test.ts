import { describe, expect, it } from "vitest";
import type { CommandResult, CommandRunner } from "../ports/command-runner.ts";
import { GhReviewGate } from "./gh-review-gate.ts";

const fakeRunner = (result: CommandResult): CommandRunner & { calls: string[][] } => {
  const calls: string[][] = [];
  return {
    calls,
    run: async (command, args) => {
      calls.push([command, ...args]);
      return result;
    },
  };
};

const ok = (stdout = "") => fakeRunner({ exitCode: 0, stdout, stderr: "" });

describe("GhReviewGate", () => {
  it("reads the reviewer's login", async () => {
    const runner = ok("nukiro\n");

    expect(await new GhReviewGate(runner).currentUser()).toBe("nukiro");
    expect(runner.calls).toEqual([["gh", "api", "user", "--jq", ".login"]]);
  });

  it("sets the human-review commit status", async () => {
    const runner = ok();

    await new GhReviewGate(runner).setStatus("abc123", "All 3 must-review files checked.");

    expect(runner.calls).toEqual([
      [
        "gh",
        "api",
        "-X",
        "POST",
        "repos/{owner}/{repo}/statuses/abc123",
        "-f",
        "state=success",
        "-f",
        "context=human-review",
        "-f",
        "description=All 3 must-review files checked.",
      ],
    ]);
  });

  it("comments on the PR", async () => {
    const runner = ok();

    await new GhReviewGate(runner).comment(42, "Human review: done.");

    expect(runner.calls).toEqual([["gh", "pr", "comment", "42", "--body", "Human review: done."]]);
  });

  it("throws when gh fails", async () => {
    const runner = fakeRunner({ exitCode: 1, stdout: "", stderr: "HTTP 403" });

    await expect(new GhReviewGate(runner).comment(42, "x")).rejects.toThrow(/HTTP 403/);
  });
});
