// Entry point for `pnpm review:build <pr>`: reads `.review/<pr>/notes.json`, writes `.review/<pr>/report.json`.
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { CliGitRepository } from "../src/adapters/cli-git-repository.ts";
import { GhPullRequests } from "../src/adapters/gh-pull-requests.ts";
import { ProcessCommandRunner } from "../src/adapters/process-command-runner.ts";
import { buildReport } from "../src/build-report.ts";
import { parseNotes } from "../src/parse-notes.ts";
import { readPrArgument, reviewDirectory } from "./review-paths.ts";

const pr = readPrArgument(process.argv);
const runner = new ProcessCommandRunner({ cwd: process.cwd() });
const dir = await reviewDirectory(runner, pr);

const notes = parseNotes(JSON.parse(await readFile(join(dir, "notes.json"), "utf8")));
if (!notes.ok) {
  console.error(`notes.json: ${notes.error}`);
  process.exit(1);
}

const result = await buildReport(
  { git: new CliGitRepository(runner), pullRequests: new GhPullRequests(runner) },
  { pr, notes: notes.notes },
);
if (!result.ok) {
  console.error(result.error);
  process.exit(1);
}

await writeFile(join(dir, "report.json"), `${JSON.stringify(result.report)}\n`);
console.log(`Built the review report for #${pr}: ${result.report.files.length} files.`);
console.log(`Serve it with \`pnpm review ${pr}\`.`);
