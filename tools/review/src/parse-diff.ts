import type { DiffLine, FileDiff, Hunk } from "./report.ts";

type MutableFile = {
  path: string;
  oldPath?: string;
  status: FileDiff["status"];
  binary: boolean;
  hunks: { header: string; lines: DiffLine[] }[];
};

const HUNK_HEADER = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/;

const toFileDiff = ({ path, oldPath, status, binary, hunks }: MutableFile): FileDiff => {
  const frozen: readonly Hunk[] = hunks;
  return oldPath === undefined
    ? { path, status, binary, hunks: frozen }
    : { path, oldPath, status, binary, hunks: frozen };
};

/** Parses `git diff` output (no color, `a/` and `b/` prefixes) into files, hunks and numbered lines. */
export const parseDiff = (unified: string): readonly FileDiff[] => {
  const files: MutableFile[] = [];
  let file: MutableFile | undefined;
  let hunk: MutableFile["hunks"][number] | undefined;
  let oldLine = 0;
  let newLine = 0;

  for (const line of unified.split("\n")) {
    const header = /^diff --git a\/(.*) b\/(.*)$/.exec(line);
    if (header) {
      file = { path: header[2] ?? "", status: "modified", binary: false, hunks: [] };
      files.push(file);
      hunk = undefined;
      continue;
    }
    if (!file) continue;

    const hunkHeader = HUNK_HEADER.exec(line);
    if (hunkHeader) {
      hunk = { header: line, lines: [] };
      file.hunks.push(hunk);
      oldLine = Number(hunkHeader[1]);
      newLine = Number(hunkHeader[2]);
      continue;
    }

    if (!hunk) {
      if (line.startsWith("new file mode")) file.status = "added";
      else if (line.startsWith("deleted file mode")) file.status = "deleted";
      else if (line.startsWith("rename from ")) {
        file.oldPath = line.slice("rename from ".length);
        file.status = "renamed";
      } else if (line.startsWith("rename to ")) file.path = line.slice("rename to ".length);
      else if (line.startsWith("Binary files ")) file.binary = true;
      continue;
    }

    const text = line.slice(1);
    if (line.startsWith("+")) hunk.lines.push({ kind: "add", text, newLine: newLine++ });
    else if (line.startsWith("-")) hunk.lines.push({ kind: "del", text, oldLine: oldLine++ });
    else if (line.startsWith(" ")) {
      hunk.lines.push({ kind: "context", text, oldLine: oldLine++, newLine: newLine++ });
    }
    // "\ No newline at end of file" and the trailing empty line carry no content.
  }

  return files.map(toFileDiff);
};
