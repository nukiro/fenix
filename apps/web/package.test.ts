import { describe, expect, it } from "vitest";
import packageJson from "./package.json" with { type: "json" };

const nextScripts = Object.entries(packageJson.scripts).filter(([, command]) =>
  /\bnext\b/.test(command),
);

describe("@fenix/web scripts", () => {
  it("run next in dev, build and start", () => {
    expect(nextScripts.map(([name]) => name)).toEqual(
      expect.arrayContaining(["dev", "build", "start"]),
    );
  });

  it.each(nextScripts)("%s disables Next.js telemetry", (_name, command) => {
    expect(command).toMatch(/^NEXT_TELEMETRY_DISABLED=1 next /);
  });
});
