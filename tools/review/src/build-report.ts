import { extractTestNames } from "./extract-test-names.ts";
import { parseDiff } from "./parse-diff.ts";
import type { GitRepository } from "./ports/git-repository.ts";
import type { PullRequests } from "./ports/pull-requests.ts";
import {
  type FileDiff,
  type FileNote,
  type FileTests,
  type Notes,
  PRIORITIES,
  type Report,
  type ReportFile,
} from "./report.ts";

export type BuildReportDependencies = {
  readonly git: GitRepository;
  readonly pullRequests: PullRequests;
};

export type BuildReportResult =
  | { readonly ok: true; readonly report: Report }
  | { readonly ok: false; readonly error: string };

const TEST_FILE = /\.test\.(tsx?)$/;
const SOURCE_FILE = /\.(tsx?)$/;

/** Tests sit next to the code (CONVENTIONS.md): `a.ts` → `a.test.ts`; a test file shows its own. */
const findTests = async (
  git: GitRepository,
  head: string,
  file: FileDiff,
  after: string | undefined,
): Promise<FileTests | undefined> => {
  if (TEST_FILE.test(file.path)) {
    return after === undefined ? undefined : { path: file.path, names: extractTestNames(after) };
  }
  if (!SOURCE_FILE.test(file.path)) return undefined;
  const testPath = file.path.replace(SOURCE_FILE, ".test.$1");
  const source = await git.show(head, testPath);
  return source === undefined ? undefined : { path: testPath, names: extractTestNames(source) };
};

const toReportFile = async (
  git: GitRepository,
  base: string,
  head: string,
  file: FileDiff,
  note: FileNote | undefined,
): Promise<ReportFile> => {
  const before =
    file.binary || file.status === "added"
      ? undefined
      : await git.show(base, file.oldPath ?? file.path);
  const after =
    file.binary || file.status === "deleted" ? undefined : await git.show(head, file.path);
  const tests = await findTests(git, head, file, after);
  return {
    ...file,
    priority: note?.priority ?? "optional",
    ...(note?.purpose !== undefined && { purpose: note.purpose }),
    ...(note && { explanation: note.explanation }),
    ...(note?.decision !== undefined && { decision: note.decision }),
    ...(before !== undefined && { before }),
    ...(after !== undefined && { after }),
    ...(tests && { tests }),
  };
};

/** Builds the self-contained report for a PR: its diff from the merge base, full files, tests and notes. */
export const buildReport = async (
  { git, pullRequests }: BuildReportDependencies,
  input: { readonly pr: number; readonly notes: Notes },
): Promise<BuildReportResult> => {
  const pullRequest = await pullRequests.view(input.pr);
  const head = pullRequest.headRefOid;
  const base = await git.mergeBase(`origin/${pullRequest.baseRefName}`, head);
  const diff = parseDiff(await git.diff(base, head));

  const paths = new Set(diff.map((file) => file.path));
  const stale = input.notes.files.find((note) => !paths.has(note.path));
  if (stale) {
    return { ok: false, error: `Note for ${stale.path}, which isn't in the PR's diff.` };
  }
  const { overview } = input.notes;
  const lost = overview?.startHere.find((entry) => !paths.has(entry.path));
  if (lost) {
    return { ok: false, error: `Start here lists ${lost.path}, which isn't in the PR's diff.` };
  }

  // Reading order: priority first, then the worker's order; unnoted files last, in diff order.
  const order = new Map(input.notes.files.map((note, index) => [note.path, index]));
  const notes = new Map(input.notes.files.map((note) => [note.path, note]));
  const files = await Promise.all(
    diff.map((file) => toReportFile(git, base, head, file, notes.get(file.path))),
  );
  const noteIndex = (file: ReportFile) => order.get(file.path) ?? Number.MAX_SAFE_INTEGER;
  // `sort` is stable, so files that tie keep the diff order.
  const sorted = files.sort(
    (a, b) =>
      PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority) ||
      noteIndex(a) - noteIndex(b),
  );

  return {
    ok: true,
    report: {
      pr: pullRequest.number,
      title: pullRequest.title,
      url: pullRequest.url,
      base,
      head,
      ...(overview && { overview }),
      files: sorted,
    },
  };
};
