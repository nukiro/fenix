import { describe, expect, it } from "vitest";
import { generateApiKey, hashApiKey } from "./api-key.ts";

describe("generateApiKey", () => {
  it("generates a long, random, prefixed key", () => {
    const first = generateApiKey();
    const second = generateApiKey();

    expect(first).toMatch(/^fenix_[A-Za-z0-9_-]{43}$/);
    expect(first).not.toBe(second);
  });
});

describe("hashApiKey", () => {
  it("hashes the key with SHA-256 as hex", () => {
    expect(hashApiKey("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });
});
