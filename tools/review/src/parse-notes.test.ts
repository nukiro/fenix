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

  it("accepts the file's purpose", () => {
    const input = {
      files: [{ path: "a.ts", priority: "must", purpose: "The Company types.", explanation: "x" }],
    };

    expect(parseNotes(input)).toEqual({ ok: true, notes: input });
  });

  it("rejects a purpose that isn't text", () => {
    expect(
      parseNotes({ files: [{ path: "a.ts", priority: "must", purpose: 1, explanation: "x" }] }),
    ).toEqual({ ok: false, error: "a.ts: purpose must be text." });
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

  describe("overview", () => {
    const overview = {
      startHere: [{ path: "a.ts", why: "The use case." }],
      flow: "flowchart LR\n  A --> B",
      decisionsOutsidePlan: [
        { decision: "Strict CSP.", why: "No inline scripts.", issue: 73 },
        { decision: "Random port.", why: "Parallel sessions." },
      ],
      layers: [{ name: "Use cases", look: "No git calls." }],
    };

    it("accepts an overview", () => {
      expect(parseNotes({ overview, files: [] })).toEqual({
        ok: true,
        notes: { overview, files: [] },
      });
    });

    it("accepts an overview without a flow, and empty lists", () => {
      const minimal = { startHere: [], decisionsOutsidePlan: [], layers: [] };

      expect(parseNotes({ overview: minimal, files: [] })).toEqual({
        ok: true,
        notes: { overview: minimal, files: [] },
      });
    });

    it.each([
      ["not an object", 1],
      ["start here not a list", { ...overview, startHere: {} }],
      ["a start here entry without why", { ...overview, startHere: [{ path: "a.ts" }] }],
      ["a flow not text", { ...overview, flow: 1 }],
      ["a decision without why", { ...overview, decisionsOutsidePlan: [{ decision: "x" }] }],
      [
        "an issue not a number",
        { ...overview, decisionsOutsidePlan: [{ decision: "x", why: "y", issue: "73" }] },
      ],
      ["a layer without look", { ...overview, layers: [{ name: "Domain" }] }],
    ])("rejects %s", (_case, value) => {
      expect(parseNotes({ overview: value, files: [] })).toMatchObject({ ok: false });
    });
  });
});
