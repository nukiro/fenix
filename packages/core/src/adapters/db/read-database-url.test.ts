import { describe, expect, it } from "vitest";
import { readDatabaseUrl } from "./read-database-url.ts";

describe("readDatabaseUrl", () => {
  it("returns DATABASE_URL", () => {
    const url = "postgres://fenix:fenix@localhost:5432/fenix";

    expect(readDatabaseUrl({ DATABASE_URL: url })).toBe(url);
  });

  it.each([{}, { DATABASE_URL: "" }, { DATABASE_URL: "not a url" }])(
    "fails when DATABASE_URL is missing or invalid: %o",
    (env) => {
      expect(() => readDatabaseUrl(env)).toThrow(/DATABASE_URL is missing or invalid/);
    },
  );
});
