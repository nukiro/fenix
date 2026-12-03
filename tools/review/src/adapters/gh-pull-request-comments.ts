import type { CommandRunner } from "../ports/command-runner.ts";
import type {
  LineComment,
  NewLineComment,
  PullRequestComments,
} from "../ports/pull-request-comments.ts";

const REPOSITORY =
  "query($owner:String!,$name:String!,$pr:Int!){repository(owner:$owner,name:$name)";

const LIST_THREADS = `${REPOSITORY}{pullRequest(number:$pr){reviewThreads(first:100){nodes{path line diffSide isOutdated comments(first:50){nodes{body author{login} state}}}}}}}`;

const FIND_PENDING_REVIEW = `${REPOSITORY}{pullRequest(number:$pr){id reviews(states:PENDING,first:20){nodes{id viewerDidAuthor}}}}}`;

const START_REVIEW =
  "mutation($pullRequest:ID!,$commit:GitObjectID!){addPullRequestReview(input:{pullRequestId:$pullRequest,commitOID:$commit}){pullRequestReview{id}}}";

const ADD_THREAD =
  "mutation($review:ID!,$path:String!,$line:Int!,$side:DiffSide!,$body:String!){addPullRequestReviewThread(input:{pullRequestReviewId:$review,path:$path,line:$line,side:$side,body:$body}){thread{id}}}";

type Json = Record<string, unknown>;

const isRecord = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Follows `path` through nested objects; undefined as soon as a step is missing. */
const dig = (value: unknown, ...path: string[]): unknown =>
  path.reduce<unknown>((current, key) => (isRecord(current) ? current[key] : undefined), value);

const nodes = (value: unknown, ...path: string[]): unknown[] => {
  const list = dig(value, ...path, "nodes");
  return Array.isArray(list) ? list : [];
};

const unexpected = (what: string) => new Error(`GitHub returned unexpected data for ${what}.`);

const toComments = (thread: unknown): LineComment[] => {
  const path = dig(thread, "path");
  const line = dig(thread, "line");
  const side = dig(thread, "diffSide");
  // Outdated threads point at code the head no longer has.
  if (dig(thread, "isOutdated") === true || typeof line !== "number") return [];
  if (typeof path !== "string" || (side !== "LEFT" && side !== "RIGHT")) return [];
  return nodes(thread, "comments").flatMap((comment) => {
    const body = dig(comment, "body");
    if (typeof body !== "string") return [];
    const login = dig(comment, "author", "login");
    return [
      {
        path,
        side,
        line,
        body,
        // GitHub shows deleted accounts as "ghost".
        author: typeof login === "string" ? login : "ghost",
        pending: dig(comment, "state") === "PENDING",
      },
    ];
  });
};

/**
 * Review comments through GitHub's GraphQL API, with the reviewer's own `gh`: comments go to their
 * pending review, which only they see until they submit it on GitHub (HARDENING.md).
 */
export class GhPullRequestComments implements PullRequestComments {
  readonly #runner: CommandRunner;

  constructor(runner: CommandRunner) {
    this.#runner = runner;
  }

  async list(pr: number): Promise<readonly LineComment[]> {
    const data = await this.#graphql(
      LIST_THREADS,
      { pr: String(pr), owner: "{owner}", name: "{repo}" },
      {},
    );
    if (!isRecord(dig(data, "repository", "pullRequest"))) throw unexpected(`#${pr}'s comments`);
    return nodes(data, "repository", "pullRequest", "reviewThreads").flatMap(toComments);
  }

  async add(pr: number, head: string, comment: NewLineComment): Promise<void> {
    const review = await this.#pendingReview(pr, head);
    await this.#graphql(
      ADD_THREAD,
      { line: String(comment.line) },
      { review, path: comment.path, side: comment.side, body: comment.body },
    );
  }

  /** The reviewer's own pending review on the PR, started on `head` if there is none. */
  async #pendingReview(pr: number, head: string): Promise<string> {
    const data = await this.#graphql(
      FIND_PENDING_REVIEW,
      { pr: String(pr), owner: "{owner}", name: "{repo}" },
      {},
    );
    const pullRequest = dig(data, "repository", "pullRequest", "id");
    if (typeof pullRequest !== "string") throw unexpected(`#${pr}'s pending review`);
    const own = nodes(data, "repository", "pullRequest", "reviews").find(
      (review) => dig(review, "viewerDidAuthor") === true,
    );
    const ownId = dig(own, "id");
    if (typeof ownId === "string") return ownId;

    const started = await this.#graphql(START_REVIEW, {}, { pullRequest, commit: head });
    const id = dig(started, "addPullRequestReview", "pullRequestReview", "id");
    if (typeof id !== "string") throw unexpected(`a new review on #${pr}`);
    return id;
  }

  /**
   * One GraphQL call. `typed` fields go with `-F` (numbers, gh's `{owner}`/`{repo}` placeholders);
   * `raw` ones with `-f`, so text like a comment body is always sent as written.
   */
  async #graphql(
    query: string,
    typed: Readonly<Record<string, string>>,
    raw: Readonly<Record<string, string>>,
  ): Promise<unknown> {
    const fields = [
      ...Object.entries(typed).flatMap(([key, value]) => ["-F", `${key}=${value}`]),
      ...Object.entries(raw).flatMap(([key, value]) => ["-f", `${key}=${value}`]),
    ];
    const result = await this.#runner.run("gh", [
      "api",
      "graphql",
      ...fields,
      "-f",
      `query=${query}`,
    ]);
    if (result.exitCode !== 0) throw new Error(`gh api graphql failed: ${result.stderr.trim()}`);
    return dig(JSON.parse(result.stdout), "data");
  }
}
