import type { CommandRunner } from "../ports/command-runner.ts";
import type { GitRepository } from "../ports/git-repository.ts";

export class CliGitRepository implements GitRepository {
  readonly #runner: CommandRunner;

  constructor(runner: CommandRunner) {
    this.#runner = runner;
  }

  async mergeBase(a: string, b: string): Promise<string> {
    return (await this.#git("merge-base", a, b)).trim();
  }

  diff(base: string, head: string): Promise<string> {
    return this.#git("diff", "--no-color", "--no-ext-diff", "-M", base, head);
  }

  async show(ref: string, path: string): Promise<string | undefined> {
    const result = await this.#runner.run("git", ["show", `${ref}:${path}`]);
    return result.exitCode === 0 ? result.stdout : undefined;
  }

  async #git(...args: string[]): Promise<string> {
    const result = await this.#runner.run("git", ["-c", "core.quotePath=false", ...args]);
    if (result.exitCode !== 0) {
      throw new Error(`git ${args[0]} failed: ${result.stderr.trim()}`);
    }
    return result.stdout;
  }
}
