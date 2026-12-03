import { execFile } from "node:child_process";
import type { CommandResult, CommandRunner } from "../ports/command-runner.ts";

// Diffs of large PRs (lockfiles) are big; the default 1 MB buffer would cut them.
const MAX_BUFFER = 256 * 1024 * 1024;

export class ProcessCommandRunner implements CommandRunner {
  readonly #cwd: string;

  constructor(options: { readonly cwd: string }) {
    this.#cwd = options.cwd;
  }

  run(command: string, args: readonly string[]): Promise<CommandResult> {
    return new Promise((resolve, reject) => {
      execFile(
        command,
        args,
        { cwd: this.#cwd, maxBuffer: MAX_BUFFER, encoding: "utf8" },
        (error, stdout, stderr) => {
          if (error && typeof error.code !== "number") {
            reject(error);
            return;
          }
          resolve({ exitCode: error ? Number(error.code) : 0, stdout, stderr });
        },
      );
    });
  }
}
