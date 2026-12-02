import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import nextConfig from "./next.config";

describe("next.config", () => {
  it("builds a standalone server for the container", () => {
    expect(nextConfig.output).toBe("standalone");
  });

  it("traces the standalone output from the monorepo root", () => {
    expect(nextConfig.outputFileTracingRoot).toBe(resolve(import.meta.dirname, "../.."));
  });

  it("compiles the TypeScript sources of @fenix/core", () => {
    expect(nextConfig.transpilePackages).toEqual(["@fenix/core"]);
  });

  it("turns off the agent upgrade nudge and its advisory check", () => {
    expect(nextConfig.experimental?.agentUpgrade).toBe(false);
  });

  it("doesn't announce the framework", () => {
    expect(nextConfig.poweredByHeader).toBe(false);
  });

  it("sends the baseline security headers on every path", async () => {
    const rules = await nextConfig.headers?.();

    expect(rules).toEqual([
      {
        source: "/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Permissions-Policy",
            value:
              "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
          },
        ],
      },
    ]);
  });
});
