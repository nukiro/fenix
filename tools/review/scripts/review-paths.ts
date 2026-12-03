// Shared by the review entry points: the PR argument and its bundle directory.
import { join } from "node:path";
import type { CommandRunner } from "../src/ports/command-runner.ts";

export const readPrArgument = (argv: readonly string[]): number => {
  const pr = Number(argv[2]);
  if (!Number.isInteger(pr) || pr <= 0) {
    console.error("Usage: pnpm review:build <pr> | pnpm review <pr>");
    process.exit(1);
  }
  return pr;
};

/** `.review/<pr>` at the root of the current checkout (a worktree has its own). */
export const reviewDirectory = async (runner: CommandRunner, pr: number): Promise<string> => {
  const root = await runner.run("git", ["rev-parse", "--show-toplevel"]);
  if (root.exitCode !== 0) throw new Error(`Not in a git checkout: ${root.stderr.trim()}`);
  return join(root.stdout.trim(), ".review", String(pr));
};
