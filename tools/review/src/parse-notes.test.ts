import { describe, expect, it } from "vitest";
import { parseNotes } from "./parse-notes.ts";

describe("parseNotes", () => {
  it("accepts notes with and without a plan decision", () => {
    const input = {
      files: [
        { path: "a.ts", priority: "must", explanation: "The use case.", decision: "Kept sync." },
        { path: "b.ts", priority: "optional", explanation: "Wiring." },
      ],
    };

    expect(parseNotes(input)).toEqual({ ok: true, notes: input });
  });

  it("drops unknown fields", () => {
    const result = parseNotes({
      extra: 1,
      files: [{ path: "a.ts", priority: "should", explanation: "x", other: true }],
    });

    expect(result).toEqual({
      ok: true,
      notes: { files: [{ path: "a.ts", priority: "should", explanation: "x" }] },
    });
  });

  it.each([
    ["not an object", "nope"],
    ["no files", {}],
    ["files not a list", { files: {} }],
    ["a file not an object", { files: [1] }],
    ["an empty path", { files: [{ path: "", priority: "must", explanation: "x" }] }],
    ["an unknown priority", { files: [{ path: "a.ts", priority: "high", explanation: "x" }] }],
    ["no explanation", { files: [{ path: "a.ts", priority: "must" }] }],
    [
      "a decision not text",
      { files: [{ path: "a.ts", priority: "must", explanation: "x", decision: 1 }] },
    ],
  ])("rejects %s", (_case, input) => {
    expect(parseNotes(input)).toMatchObject({ ok: false });
  });

  it("rejects the same path twice", () => {
    const note = { path: "a.ts", priority: "must", explanation: "x" };

    expect(parseNotes({ files: [note, note] })).toEqual({
      ok: false,
      error: "a.ts has more than one note.",
    });
  });
});
