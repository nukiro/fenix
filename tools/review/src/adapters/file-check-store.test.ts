import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { EMPTY_CHECK_STATE } from "../check-state.ts";
import { FileCheckStore } from "./file-check-store.ts";

let dir: string;
let store: FileCheckStore;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "fenix-review-checks-"));
  store = new FileCheckStore(dir);
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("FileCheckStore", () => {
  it("starts empty", async () => {
    expect(await store.load(42, "head-a")).toEqual(EMPTY_CHECK_STATE);
  });

  it("saves to <dir>/<pr>/checks.json and loads it back", async () => {
    await store.save(42, "head-a", { checked: new Set(["a.ts", "b.ts"]), passed: true });

    expect(await new FileCheckStore(dir).load(42, "head-a")).toEqual({
      checked: new Set(["a.ts", "b.ts"]),
      passed: true,
    });
    expect(JSON.parse(await readFile(join(dir, "42", "checks.json"), "utf8"))).toEqual({
      "head-a": { checked: ["a.ts", "b.ts"], passed: true },
    });
  });

  it("keeps each head and each PR apart", async () => {
    await store.save(42, "head-a", { checked: new Set(["a.ts"]), passed: false });
    await store.save(42, "head-b", { checked: new Set(["b.ts"]), passed: false });

    expect(await store.load(42, "head-a")).toEqual({ checked: new Set(["a.ts"]), passed: false });
    expect(await store.load(42, "head-b")).toEqual({ checked: new Set(["b.ts"]), passed: false });
    expect(await store.load(7, "head-a")).toEqual(EMPTY_CHECK_STATE);
  });
});
