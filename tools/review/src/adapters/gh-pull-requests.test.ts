import { describe, expect, it } from "vitest";
import type { CommandResult, CommandRunner } from "../ports/command-runner.ts";
import { GhPullRequests } from "./gh-pull-requests.ts";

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

const info = {
  number: 42,
  title: "Send surveys",
  url: "https://github.com/nukiro/fenix/pull/42",
  baseRefName: "main",
  headRefOid: "abc123",
};

describe("GhPullRequests", () => {
  it("reads the pull request with gh", async () => {
    const runner = fakeRunner({ exitCode: 0, stdout: JSON.stringify(info), stderr: "" });

    expect(await new GhPullRequests(runner).view(42)).toEqual(info);
    expect(runner.calls).toEqual([
      ["gh", "pr", "view", "42", "--json", "number,title,url,baseRefName,headRefOid"],
    ]);
  });

  it("throws when gh fails", async () => {
    const runner = fakeRunner({ exitCode: 1, stdout: "", stderr: "no pull requests found" });

    await expect(new GhPullRequests(runner).view(42)).rejects.toThrow(/no pull requests found/);
  });

  it("throws when gh returns something unexpected", async () => {
    const runner = fakeRunner({ exitCode: 0, stdout: '{"number":"42"}', stderr: "" });

    await expect(new GhPullRequests(runner).view(42)).rejects.toThrow(/unexpected/);
  });
});
