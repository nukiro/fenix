import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { generateLinkToken } from "./link-token.ts";

describe("generateLinkToken", () => {
  it("generates a 256-bit random, URL-safe token", () => {
    const first = generateLinkToken();
    const second = generateLinkToken();

    expect(first.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(first.token).not.toBe(second.token);
  });

  it("returns the token's SHA-256 hash as hex, the only part stored", () => {
    const { token, tokenHash } = generateLinkToken();

    expect(tokenHash).toBe(createHash("sha256").update(token).digest("hex"));
  });
});
