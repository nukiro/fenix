export type CommandResult = {
  readonly exitCode: number;
  readonly stdout: string;
  readonly stderr: string;
};

/** Runs an external program (git, gh). A non-zero exit is a result, not an error. */
export interface CommandRunner {
  run(command: string, args: readonly string[]): Promise<CommandResult>;
}
