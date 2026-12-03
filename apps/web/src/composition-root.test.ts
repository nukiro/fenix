import { randomUUIDv7 } from "node:crypto";
import { surveys } from "@fenix/core/adapters/db/schema.ts";
import { seed } from "@fenix/core/adapters/db/seed.ts";
import { createTestDatabase, type TestDatabase } from "@fenix/core/adapters/db/test-database.ts";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { composeSendSurvey } from "./composition-root.ts";
import type { Config } from "./read-config.ts";

const API_KEY = "fenix_test-key";

const config: Config = {
  databaseUrl: "unused: the test passes its own database",
  resendApiKey: null,
  emailFrom: "fenix <surveys@example.com>",
  appUrl: "http://localhost:3000",
};

const input = () => ({
  apiKey: API_KEY,
  eventKey: "order-delivered",
  email: "person@example.com",
  occurredAt: new Date(),
});

let testDatabase: TestDatabase;

beforeEach(async () => {
  testDatabase = await createTestDatabase();
  await seed(testDatabase.db, {
    generateApiKey: () => API_KEY,
    generateId: randomUUIDv7,
    now: () => new Date(),
  });
});

afterEach(async () => {
  await testDatabase.drop();
});

const unusedFetch: typeof fetch = async () => {
  throw new Error("fetch must not be called");
};

describe("composeSendSurvey", () => {
  it("prints the email to the console when there is no Resend key", async () => {
    const printed: string[] = [];
    const sendSurvey = composeSendSurvey(config, {
      db: testDatabase.db,
      fetch: unusedFetch,
      log: (message) => printed.push(message),
    });

    const result = await sendSurvey(input());

    expect(result).toEqual({ ok: true });
    expect(printed).toEqual([expect.stringMatching(/http:\/\/localhost:3000\/s\/[\w-]{43}/)]);
    const [stored] = await testDatabase.db.select().from(surveys);
    expect(stored?.sentAt).toBeInstanceOf(Date);
  });

  it("sends the email through Resend when there is a key", async () => {
    const urls: string[] = [];
    const fetch: typeof globalThis.fetch = async (url) => {
      urls.push(String(url));
      return new Response("{}", { status: 200 });
    };
    const sendSurvey = composeSendSurvey(
      { ...config, resendApiKey: "re_test" },
      { db: testDatabase.db, fetch, log: () => {} },
    );

    expect(await sendSurvey(input())).toEqual({ ok: true });
    expect(urls).toEqual(["https://api.resend.com/emails"]);
  });
});
