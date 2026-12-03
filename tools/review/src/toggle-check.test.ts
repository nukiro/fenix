import { describe, expect, it } from "vitest";
import { type CheckState, EMPTY_CHECK_STATE } from "./check-state.ts";
import type { CheckStore } from "./ports/check-store.ts";
import type { ReviewGate } from "./ports/review-gate.ts";
import { reportFixture } from "./report-fixture.ts";
import { toggleCheck } from "./toggle-check.ts";

// The fixture has one must file (src/send-survey.ts), one should and two optional.
const report = reportFixture();
const MUST = "src/send-survey.ts";

const memoryCheckStore = (initial: CheckState = EMPTY_CHECK_STATE) => {
  const states = new Map<string, CheckState>([["42:head-sha", initial]]);
  const store: CheckStore = {
    load: async (pr, head) => states.get(`${pr}:${head}`) ?? EMPTY_CHECK_STATE,
    save: async (pr, head, state) => {
      states.set(`${pr}:${head}`, state);
    },
  };
  return { store, current: () => states.get("42:head-sha") };
};

const fakeGate = (options: { fail?: boolean } = {}) => {
  const calls: string[] = [];
  const gate: ReviewGate = {
    currentUser: async () => "nukiro",
    setStatus: async (head, description) => {
      if (options.fail) throw new Error("gh is down");
      calls.push(`status ${head}: ${description}`);
    },
    comment: async (pr, body) => {
      calls.push(`comment #${pr}: ${body}`);
    },
  };
  return { gate, calls };
};

describe("toggleCheck", () => {
  it("checks a file and saves it for the PR's head", async () => {
    const checks = memoryCheckStore();
    const { gate, calls } = fakeGate();

    const result = await toggleCheck(
      { checks: checks.store, gate },
      { report, path: "package.json" },
    );

    expect(result).toEqual({
      state: { checked: new Set(["package.json"]), passed: false },
      gate: "pending",
    });
    expect(checks.current()).toEqual(result.state);
    expect(calls).toEqual([]);
  });

  it("unchecks a checked file", async () => {
    const checks = memoryCheckStore({ checked: new Set(["package.json"]), passed: false });
    const { gate } = fakeGate();

    const result = await toggleCheck(
      { checks: checks.store, gate },
      { report, path: "package.json" },
    );

    expect(result.state.checked).toEqual(new Set());
  });

  it("sets human-review and comments once every must file is checked", async () => {
    const checks = memoryCheckStore();
    const { gate, calls } = fakeGate();

    const result = await toggleCheck({ checks: checks.store, gate }, { report, path: MUST });

    expect(result).toEqual({ state: { checked: new Set([MUST]), passed: true }, gate: "passed" });
    expect(checks.current()).toEqual(result.state);
    expect(calls).toEqual([
      "status head-sha: All 1 must-review files checked by @nukiro.",
      "comment #42: Human review: all 1 must-review files checked at head-sh.",
    ]);
  });

  it("passes once per head: unchecking doesn't revoke it and nothing is posted again", async () => {
    const checks = memoryCheckStore({ checked: new Set([MUST]), passed: true });
    const { gate, calls } = fakeGate();

    const unchecked = await toggleCheck({ checks: checks.store, gate }, { report, path: MUST });
    const rechecked = await toggleCheck({ checks: checks.store, gate }, { report, path: MUST });

    expect(unchecked).toEqual({
      state: { checked: new Set(), passed: true },
      gate: "already-passed",
    });
    expect(rechecked.gate).toBe("already-passed");
    expect(calls).toEqual([]);
  });

  it("keeps the check when GitHub fails, so the next toggle can try again", async () => {
    const checks = memoryCheckStore();
    const { gate } = fakeGate({ fail: true });

    await expect(
      toggleCheck({ checks: checks.store, gate }, { report, path: MUST }),
    ).rejects.toThrow("gh is down");
    expect(checks.current()).toEqual({ checked: new Set([MUST]), passed: false });
  });
});
