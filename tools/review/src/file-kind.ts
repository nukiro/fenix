export type FileKind = "code" | "test" | "docs";

/** A rough kind from the extension, for the index badge; other files get none. */
export const fileKind = (path: string): FileKind | undefined => {
  if (/\.test\.tsx?$/.test(path)) return "test";
  if (/\.tsx?$/.test(path)) return "code";
  if (path.endsWith(".md")) return "docs";
  return undefined;
};
