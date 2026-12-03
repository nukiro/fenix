export interface GitRepository {
  mergeBase(a: string, b: string): Promise<string>;
  /** Unified diff from `base` to `head`, renames detected. */
  diff(base: string, head: string): Promise<string>;
  /** The file's content at `ref`, or `undefined` if it doesn't exist there. */
  show(ref: string, path: string): Promise<string | undefined>;
}
