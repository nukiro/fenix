import { describe, expect, it } from "vitest";
import { readConfig } from "./read-config.ts";

const env = {
  DATABASE_URL: "postgres://fenix:fenix@localhost:5432/fenix",
  RESEND_API_KEY: "re_test",
  EMAIL_FROM: "fenix <surveys@example.com>",
  PUBLIC_APP_URL: "http://localhost:3000",
};

describe("readConfig", () => {
  it("reads the web app config", () => {
    expect(readConfig(env)).toEqual({
      databaseUrl: "postgres://fenix:fenix@localhost:5432/fenix",
      resendApiKey: "re_test",
      emailFrom: "fenix <surveys@example.com>",
      appUrl: "http://localhost:3000",
    });
  });

  it.each([{ RESEND_API_KEY: undefined }, { RESEND_API_KEY: "" }])(
    "has no Resend key when it's not set: %o",
    (override) => {
      expect(readConfig({ ...env, ...override }).resendApiKey).toBeNull();
    },
  );

  it("requires a Resend key in production", () => {
    expect(() => readConfig({ ...env, NODE_ENV: "production", RESEND_API_KEY: "" })).toThrow(
      /RESEND_API_KEY is required in production/,
    );
  });

  it("fails without a valid DATABASE_URL", () => {
    expect(() => readConfig({ ...env, DATABASE_URL: "" })).toThrow(/DATABASE_URL/);
  });

  it.each([undefined, ""])("fails without EMAIL_FROM: %o", (value) => {
    expect(() => readConfig({ ...env, EMAIL_FROM: value })).toThrow(/EMAIL_FROM is missing/);
  });

  it.each([undefined, "", "localhost:3000", "ftp://example.com"])(
    "fails without a valid http(s) PUBLIC_APP_URL: %o",
    (value) => {
      expect(() => readConfig({ ...env, PUBLIC_APP_URL: value })).toThrow(
        /PUBLIC_APP_URL is missing or invalid/,
      );
    },
  );
});
