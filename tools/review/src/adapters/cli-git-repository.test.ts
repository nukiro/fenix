import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { CliGitRepository } from "./cli-git-repository.ts";
import { ProcessCommandRunner } from "./process-command-runner.ts";

// A throwaway repo: main has a.ts; the feature branch changes it and adds b.ts.
let dir: string;
let git: CliGitRepository;
let runner: ProcessCommandRunner;

const run = async (...args: string[]) => {
  const result = await runner.run("git", [
    "-c",
    "user.name=Test",
    "-c",
    "user.email=t@test",
    ...args,
  ]);
  if (result.exitCode !== 0) throw new Error(result.stderr);
  return result.stdout.trim();
};

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "fenix-review-git-"));
  runner = new ProcessCommandRunner({ cwd: dir });
  git = new CliGitRepository(runner);
  await run("init", "-q", "-b", "main");
  await writeFile(join(dir, "a.ts"), "export const a = 1;\n");
  await run("add", ".");
  await run("commit", "-q", "-m", "base");
  await run("switch", "-q", "-c", "feature");
  await writeFile(join(dir, "a.ts"), "export const a = 2;\n");
  await writeFile(join(dir, "b.ts"), "export const b = 1;\n");
  await run("add", ".");
  await run("commit", "-q", "-m", "change");
});

afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("CliGitRepository", () => {
  it("finds the merge base", async () => {
    expect(await git.mergeBase("main", "feature")).toBe(await run("rev-parse", "main"));
  });

  it("diffs base to head", async () => {
    const diff = await git.diff("main", "feature");

    expect(diff).toContain("diff --git a/a.ts b/a.ts");
    expect(diff).toContain("+export const a = 2;");
    expect(diff).toContain("new file mode");
  });

  it("shows a file at a ref, or undefined if it isn't there", async () => {
    expect(await git.show("main", "a.ts")).toBe("export const a = 1;\n");
    expect(await git.show("feature", "b.ts")).toBe("export const b = 1;\n");
    expect(await git.show("main", "b.ts")).toBeUndefined();
  });

  it("throws when git fails", async () => {
    await expect(git.mergeBase("main", "nope")).rejects.toThrow(/git merge-base/);
  });
});
