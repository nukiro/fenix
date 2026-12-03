import {
  type DecisionOutsidePlan,
  type FileNote,
  type Notes,
  type Overview,
  PRIORITIES,
  type Priority,
} from "./report.ts";

export type ParseNotesResult =
  | { readonly ok: true; readonly notes: Notes }
  | { readonly ok: false; readonly error: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isPriority = (value: unknown): value is Priority =>
  PRIORITIES.some((priority) => priority === value);

const parseNote = (value: unknown, index: number): FileNote | string => {
  if (!isRecord(value)) return `files[${index}] must be an object.`;
  const { path, priority, purpose, explanation, decision } = value;
  if (typeof path !== "string" || path === "") return `files[${index}].path must be a file path.`;
  if (!isPriority(priority)) {
    return `${path}: priority must be one of ${PRIORITIES.join(", ")}.`;
  }
  if (purpose !== undefined && typeof purpose !== "string") return `${path}: purpose must be text.`;
  if (typeof explanation !== "string") return `${path}: explanation must be text.`;
  if (decision !== undefined && typeof decision !== "string") {
    return `${path}: decision must be text.`;
  }
  return {
    path,
    priority,
    ...(purpose !== undefined && { purpose }),
    explanation,
    ...(decision !== undefined && { decision }),
  };
};

const isText = (value: unknown): value is string => typeof value === "string";

/** A list of objects, each read by `parseItem`; a string is the error. */
const parseList = <T>(
  value: unknown,
  name: string,
  shape: string,
  parseItem: (item: Record<string, unknown>) => T | undefined,
): T[] | string => {
  if (!Array.isArray(value)) return `overview.${name} must be a list.`;
  const items: T[] = [];
  for (const [index, item] of value.entries()) {
    const parsed = isRecord(item) ? parseItem(item) : undefined;
    if (parsed === undefined) return `overview.${name}[${index}] must have ${shape}.`;
    items.push(parsed);
  }
  return items;
};

const parseOverview = (value: unknown): Overview | string => {
  if (!isRecord(value)) return "overview must be an object.";
  const startHere = parseList(value.startHere, "startHere", "path and why as text", (item) =>
    isText(item.path) && isText(item.why) ? { path: item.path, why: item.why } : undefined,
  );
  if (typeof startHere === "string") return startHere;
  const decisionsOutsidePlan = parseList(
    value.decisionsOutsidePlan,
    "decisionsOutsidePlan",
    "decision and why as text, and issue as a number if any",
    ({ decision, why, issue }): DecisionOutsidePlan | undefined => {
      if (!isText(decision) || !isText(why)) return undefined;
      if (issue === undefined) return { decision, why };
      return typeof issue === "number" ? { decision, why, issue } : undefined;
    },
  );
  if (typeof decisionsOutsidePlan === "string") return decisionsOutsidePlan;
  const layers = parseList(value.layers, "layers", "name and look as text", (item) =>
    isText(item.name) && isText(item.look) ? { name: item.name, look: item.look } : undefined,
  );
  if (typeof layers === "string") return layers;
  if (value.flow !== undefined && !isText(value.flow)) return "overview.flow must be text.";

  return value.flow === undefined
    ? { startHere, decisionsOutsidePlan, layers }
    : { startHere, flow: value.flow, decisionsOutsidePlan, layers };
};

/** Validates the worker's `notes.json` at the edge; unknown fields are dropped. */
export const parseNotes = (input: unknown): ParseNotesResult => {
  if (!isRecord(input) || !Array.isArray(input.files)) {
    return { ok: false, error: "Notes must be an object with a files list." };
  }
  const overview = input.overview === undefined ? undefined : parseOverview(input.overview);
  if (typeof overview === "string") return { ok: false, error: overview };
  const files: FileNote[] = [];
  const seen = new Set<string>();
  for (const [index, value] of input.files.entries()) {
    const note = parseNote(value, index);
    if (typeof note === "string") return { ok: false, error: note };
    if (seen.has(note.path)) return { ok: false, error: `${note.path} has more than one note.` };
    seen.add(note.path);
    files.push(note);
  }
  return { ok: true, notes: overview ? { overview, files } : { files } };
};
