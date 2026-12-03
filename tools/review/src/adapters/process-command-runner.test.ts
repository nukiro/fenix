import { describe, expect, it } from "vitest";
import { ProcessCommandRunner } from "./process-command-runner.ts";

describe("ProcessCommandRunner", () => {
  const runner = new ProcessCommandRunner({ cwd: process.cwd() });

  it("returns stdout and a zero exit code", async () => {
    expect(await runner.run("node", ["-e", "process.stdout.write('hi')"])).toEqual({
      exitCode: 0,
      stdout: "hi",
      stderr: "",
    });
  });

  it("returns a non-zero exit code and stderr instead of throwing", async () => {
    const result = await runner.run("node", ["-e", "console.error('bad'); process.exit(3)"]);

    expect(result).toMatchObject({ exitCode: 3, stderr: "bad\n" });
  });

  it("throws when the program can't start", async () => {
    await expect(runner.run("fenix-no-such-program", [])).rejects.toThrow();
  });
});
