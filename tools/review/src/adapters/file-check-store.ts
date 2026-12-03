import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { type CheckState, EMPTY_CHECK_STATE } from "../check-state.ts";
import type { CheckStore } from "../ports/check-store.ts";

type StoredState = { readonly checked: readonly string[]; readonly passed: boolean };
type StoredChecks = Readonly<Record<string, StoredState>>;

/** Checks in `<dir>/<pr>/checks.json`, keyed by head SHA. `dir` is the git-ignored `.review/`. */
export class FileCheckStore implements CheckStore {
  readonly #dir: string;

  constructor(dir: string) {
    this.#dir = dir;
  }

  async load(pr: number, head: string): Promise<CheckState> {
    const stored = (await this.#read(pr))[head];
    return stored ? { checked: new Set(stored.checked), passed: stored.passed } : EMPTY_CHECK_STATE;
  }

  async save(pr: number, head: string, state: CheckState): Promise<void> {
    const all = await this.#read(pr);
    const next: StoredChecks = {
      ...all,
      [head]: { checked: [...state.checked], passed: state.passed },
    };
    await mkdir(join(this.#dir, String(pr)), { recursive: true });
    await writeFile(this.#file(pr), `${JSON.stringify(next, null, 2)}\n`);
  }

  #file(pr: number): string {
    return join(this.#dir, String(pr), "checks.json");
  }

  async #read(pr: number): Promise<StoredChecks> {
    try {
      // Written only by this class, so trusted.
      return JSON.parse(await readFile(this.#file(pr), "utf8")) as StoredChecks;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
      throw error;
    }
  }
}
