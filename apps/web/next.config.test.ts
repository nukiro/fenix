import { describe, expect, it } from "vitest";
import nextConfig from "./next.config";

describe("next.config", () => {
  it("turns off the agent upgrade nudge and its advisory check", () => {
    expect(nextConfig.experimental?.agentUpgrade).toBe(false);
  });
});
