import { type FileNote, type Notes, PRIORITIES, type Priority } from "./report.ts";

export type ParseNotesResult =
  | { readonly ok: true; readonly notes: Notes }
  | { readonly ok: false; readonly error: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isPriority = (value: unknown): value is Priority =>
  PRIORITIES.some((priority) => priority === value);

const parseNote = (value: unknown, index: number): FileNote | string => {
  if (!isRecord(value)) return `files[${index}] must be an object.`;
  const { path, priority, explanation, decision } = value;
  if (typeof path !== "string" || path === "") return `files[${index}].path must be a file path.`;
  if (!isPriority(priority)) {
    return `${path}: priority must be one of ${PRIORITIES.join(", ")}.`;
  }
  if (typeof explanation !== "string") return `${path}: explanation must be text.`;
  if (decision !== undefined && typeof decision !== "string") {
    return `${path}: decision must be text.`;
  }
  return decision === undefined
    ? { path, priority, explanation }
    : { path, priority, explanation, decision };
};

/** Validates the worker's `notes.json` at the edge; unknown fields are dropped. */
export const parseNotes = (input: unknown): ParseNotesResult => {
  if (!isRecord(input) || !Array.isArray(input.files)) {
    return { ok: false, error: "Notes must be an object with a files list." };
  }
  const files: FileNote[] = [];
  const seen = new Set<string>();
  for (const [index, value] of input.files.entries()) {
    const note = parseNote(value, index);
    if (typeof note === "string") return { ok: false, error: note };
    if (seen.has(note.path)) return { ok: false, error: `${note.path} has more than one note.` };
    seen.add(note.path);
    files.push(note);
  }
  return { ok: true, notes: { files } };
};
