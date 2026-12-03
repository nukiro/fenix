import type { CommandRunner } from "../ports/command-runner.ts";
import type { PullRequestInfo, PullRequests } from "../ports/pull-requests.ts";

const FIELDS = ["number", "title", "url", "baseRefName", "headRefOid"] as const;

const isPullRequestInfo = (value: unknown): value is PullRequestInfo => {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.number === "number" &&
    FIELDS.slice(1).every((field) => typeof record[field] === "string")
  );
};

export class GhPullRequests implements PullRequests {
  readonly #runner: CommandRunner;

  constructor(runner: CommandRunner) {
    this.#runner = runner;
  }

  async view(pr: number): Promise<PullRequestInfo> {
    const result = await this.#runner.run("gh", [
      "pr",
      "view",
      String(pr),
      "--json",
      FIELDS.join(","),
    ]);
    if (result.exitCode !== 0) throw new Error(`gh pr view failed: ${result.stderr.trim()}`);
    const info: unknown = JSON.parse(result.stdout);
    if (!isPullRequestInfo(info))
      throw new Error(`gh pr view returned unexpected data for #${pr}.`);
    const { number, title, url, baseRefName, headRefOid } = info;
    return { number, title, url, baseRefName, headRefOid };
  }
}
