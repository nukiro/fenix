import type { CommandRunner } from "../ports/command-runner.ts";
import type { ReviewGate } from "../ports/review-gate.ts";

const CONTEXT = "human-review";

/**
 * Writes with the reviewer's own `gh`, not the fenix-ai-agent bot: checking files is a human act
 * (HARDENING.md). `{owner}/{repo}` is resolved by gh from the current checkout.
 */
export class GhReviewGate implements ReviewGate {
  readonly #runner: CommandRunner;

  constructor(runner: CommandRunner) {
    this.#runner = runner;
  }

  async currentUser(): Promise<string> {
    return (await this.#gh("api", "user", "--jq", ".login")).trim();
  }

  async setStatus(head: string, description: string): Promise<void> {
    await this.#gh(
      "api",
      "-X",
      "POST",
      `repos/{owner}/{repo}/statuses/${head}`,
      "-f",
      "state=success",
      "-f",
      `context=${CONTEXT}`,
      "-f",
      `description=${description}`,
    );
  }

  async comment(pr: number, body: string): Promise<void> {
    await this.#gh("pr", "comment", String(pr), "--body", body);
  }

  async #gh(...args: string[]): Promise<string> {
    const result = await this.#runner.run("gh", args);
    if (result.exitCode !== 0) {
      throw new Error(`gh ${args.slice(0, 2).join(" ")} failed: ${result.stderr.trim()}`);
    }
    return result.stdout;
  }
}
