// Entry point for `pnpm review <pr>`: serves `.review/<pr>/report.json` on 127.0.0.1 until stopped.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ProcessCommandRunner } from "../src/adapters/process-command-runner.ts";
import { startViewer } from "../src/adapters/start-viewer.ts";
import { type CheckState, EMPTY_CHECK_STATE } from "../src/check-state.ts";
import type { Report } from "../src/report.ts";
import { readPrArgument, reviewDirectory } from "./review-paths.ts";

const pr = readPrArgument(process.argv);
const dir = await reviewDirectory(new ProcessCommandRunner({ cwd: process.cwd() }), pr);
// Written by `pnpm review:build`, so trusted.
const report = JSON.parse(await readFile(join(dir, "report.json"), "utf8")) as Report;

let state: CheckState = EMPTY_CHECK_STATE;
const viewer = await startViewer(
  {
    report,
    state,
    onToggle: async (path) => {
      const checked = new Set(state.checked);
      if (!checked.delete(path)) checked.add(path);
      state = { ...state, checked };
      return state;
    },
  },
  { port: 0 },
);

console.log(`Review report for #${pr}: ${viewer.url}`);
console.log("Stop with Ctrl+C.");
