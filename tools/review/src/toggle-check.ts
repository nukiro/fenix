import type { CheckState } from "./check-state.ts";
import type { CheckStore } from "./ports/check-store.ts";
import type { ReviewGate } from "./ports/review-gate.ts";
import type { Report } from "./report.ts";

export type ToggleCheckDependencies = {
  readonly checks: CheckStore;
  readonly gate: ReviewGate;
};

export type ToggleCheckResult = {
  readonly state: CheckState;
  readonly gate: "pending" | "passed" | "already-passed";
};

/**
 * Checks or unchecks a file for the report's head. When every must-review file is checked,
 * sets `human-review` once for that head; approving the PR stays an explicit act on GitHub.
 */
export const toggleCheck = async (
  { checks, gate }: ToggleCheckDependencies,
  input: { readonly report: Report; readonly path: string },
): Promise<ToggleCheckResult> => {
  const { report, path } = input;
  const current = await checks.load(report.pr, report.head);
  const checked = new Set(current.checked);
  if (!checked.delete(path)) checked.add(path);
  const toggled: CheckState = { checked, passed: current.passed };
  // Saved before GitHub is called, so a failure there never loses the reviewer's check.
  await checks.save(report.pr, report.head, toggled);

  if (current.passed) return { state: toggled, gate: "already-passed" };
  const must = report.files.filter((file) => file.priority === "must");
  if (!must.every((file) => checked.has(file.path))) return { state: toggled, gate: "pending" };

  const login = await gate.currentUser();
  await gate.setStatus(report.head, `All ${must.length} must-review files checked by @${login}.`);
  await gate.comment(
    report.pr,
    `Human review: all ${must.length} must-review files checked at ${report.head.slice(0, 7)}.`,
  );
  const passed: CheckState = { checked, passed: true };
  await checks.save(report.pr, report.head, passed);
  return { state: passed, gate: "passed" };
};
