// Entry point for `pnpm review <pr>`: serves `.review/<pr>/report.json` on 127.0.0.1 until stopped.
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { FileCheckStore } from "../src/adapters/file-check-store.ts";
import { GhReviewGate } from "../src/adapters/gh-review-gate.ts";
import { ProcessCommandRunner } from "../src/adapters/process-command-runner.ts";
import { startViewer } from "../src/adapters/start-viewer.ts";
import type { Report } from "../src/report.ts";
import { toggleCheck } from "../src/toggle-check.ts";
import { readPrArgument, reviewDirectory } from "./review-paths.ts";

const pr = readPrArgument(process.argv);
const runner = new ProcessCommandRunner({ cwd: process.cwd() });
const dir = await reviewDirectory(runner, pr);
// Written by `pnpm review:build`, so trusted.
const report = JSON.parse(await readFile(join(dir, "report.json"), "utf8")) as Report;

const checks = new FileCheckStore(dirname(dir));
const gate = new GhReviewGate(runner);
const assets = {
  "viewer.js": await readFile(new URL("../client/viewer.js", import.meta.url), "utf8"),
  // Mermaid's self-contained browser bundle, from the dev dependency.
  "mermaid.js": await readFile(new URL(import.meta.resolve("mermaid/dist/mermaid.min.js")), "utf8"),
};
const viewer = await startViewer(
  {
    report,
    assets,
    state: await checks.load(report.pr, report.head),
    onToggle: async (path) => {
      const result = await toggleCheck({ checks, gate }, { report, path });
      if (result.gate === "passed") {
        console.log(`human-review set on ${report.head.slice(0, 7)} and commented on #${pr}.`);
      }
      return result.state;
    },
  },
  { port: 0 },
);

console.log(`Review report for #${pr}: ${viewer.url}`);
console.log("Stop with Ctrl+C.");
