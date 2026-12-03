import { describe, expect, it } from "vitest";
import { parseDiff } from "./parse-diff.ts";

const diff = (...lines: string[]) => `${lines.join("\n")}\n`;

describe("parseDiff", () => {
  it("returns nothing for an empty diff", () => {
    expect(parseDiff("")).toEqual([]);
  });

  it("parses a modified file with line numbers", () => {
    const files = parseDiff(
      diff(
        "diff --git a/src/a.ts b/src/a.ts",
        "index 1111111..2222222 100644",
        "--- a/src/a.ts",
        "+++ b/src/a.ts",
        "@@ -1,3 +1,3 @@ export const a = 1;",
        " one",
        "-two",
        "+TWO",
        " three",
      ),
    );

    expect(files).toEqual([
      {
        path: "src/a.ts",
        status: "modified",
        binary: false,
        hunks: [
          {
            header: "@@ -1,3 +1,3 @@ export const a = 1;",
            lines: [
              { kind: "context", text: "one", oldLine: 1, newLine: 1 },
              { kind: "del", text: "two", oldLine: 2 },
              { kind: "add", text: "TWO", newLine: 2 },
              { kind: "context", text: "three", oldLine: 3, newLine: 3 },
            ],
          },
        ],
      },
    ]);
  });

  it("parses added, deleted, renamed and binary files", () => {
    const files = parseDiff(
      diff(
        "diff --git a/new.ts b/new.ts",
        "new file mode 100644",
        "index 0000000..1111111",
        "--- /dev/null",
        "+++ b/new.ts",
        "@@ -0,0 +1 @@",
        "+hello",
        "\\ No newline at end of file",
        "diff --git a/old.ts b/old.ts",
        "deleted file mode 100644",
        "index 1111111..0000000",
        "--- a/old.ts",
        "+++ /dev/null",
        "@@ -1 +0,0 @@",
        "-bye",
        "diff --git a/from.ts b/to.ts",
        "similarity index 100%",
        "rename from from.ts",
        "rename to to.ts",
        "diff --git a/logo.png b/logo.png",
        "index 1111111..2222222 100644",
        "Binary files a/logo.png and b/logo.png differ",
      ),
    );

    expect(
      files.map(({ path, oldPath, status, binary }) => ({ path, oldPath, status, binary })),
    ).toEqual([
      { path: "new.ts", oldPath: undefined, status: "added", binary: false },
      { path: "old.ts", oldPath: undefined, status: "deleted", binary: false },
      { path: "to.ts", oldPath: "from.ts", status: "renamed", binary: false },
      { path: "logo.png", oldPath: undefined, status: "modified", binary: true },
    ]);
    expect(files[0]?.hunks[0]?.lines).toEqual([{ kind: "add", text: "hello", newLine: 1 }]);
    expect(files[1]?.hunks[0]?.lines).toEqual([{ kind: "del", text: "bye", oldLine: 1 }]);
    expect(files[2]?.hunks).toEqual([]);
  });

  it("keeps several hunks apart", () => {
    const files = parseDiff(
      diff(
        "diff --git a/a.ts b/a.ts",
        "--- a/a.ts",
        "+++ b/a.ts",
        "@@ -1 +1 @@",
        "-a",
        "+b",
        "@@ -10,2 +10,3 @@",
        " x",
        "+y",
        " z",
      ),
    );

    expect(files[0]?.hunks.map((hunk) => hunk.lines.length)).toEqual([2, 3]);
    expect(files[0]?.hunks[1]?.lines[2]).toEqual({
      kind: "context",
      text: "z",
      oldLine: 11,
      newLine: 12,
    });
  });
});
