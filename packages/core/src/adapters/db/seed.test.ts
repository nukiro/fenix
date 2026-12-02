import { randomUUIDv7 } from "node:crypto";
import { asc, eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { hashApiKey } from "./api-key.ts";
import type { Database } from "./database.ts";
import { apiKeys, companies, events, options, questions } from "./schema.ts";
import { seed } from "./seed.ts";
import { createTestDatabase, type TestDatabase } from "./test-database.ts";

const createdAt = new Date("2026-12-01T10:00:00Z");
const dependencies = {
  generateApiKey: () => "fenix_test-key",
  generateId: randomUUIDv7,
  now: () => createdAt,
};

let testDatabase: TestDatabase;
let db: Database;

beforeEach(async () => {
  testDatabase = await createTestDatabase();
  db = testDatabase.db;
});

afterEach(async () => {
  await testDatabase.drop();
});

describe("seed", () => {
  it("loads the example company with a hashed API key and returns the key once", async () => {
    const result = await seed(db, dependencies);

    expect(result).toEqual({ status: "seeded", apiKey: "fenix_test-key" });
    const rows = await db
      .select({ company: companies.name, keyHash: apiKeys.keyHash })
      .from(companies)
      .innerJoin(apiKeys, eq(apiKeys.companyId, companies.id));
    expect(rows).toEqual([{ company: "Example Co", keyHash: hashApiKey("fenix_test-key") }]);
  });

  it("creates the company, API key and event at the injected time", async () => {
    await seed(db, dependencies);

    const [row] = await db
      .select({
        company: companies.createdAt,
        apiKey: apiKeys.createdAt,
        event: events.createdAt,
      })
      .from(companies)
      .innerJoin(apiKeys, eq(apiKeys.companyId, companies.id))
      .innerJoin(events, eq(events.companyId, companies.id));
    expect(row).toEqual({ company: createdAt, apiKey: createdAt, event: createdAt });
  });

  it("loads the example event with its questions and options in order", async () => {
    await seed(db, dependencies);

    const rows = await db
      .select({ event: events.key, question: questions.text, option: options.label })
      .from(events)
      .innerJoin(questions, eq(questions.eventId, events.id))
      .innerJoin(options, eq(options.questionId, questions.id))
      .orderBy(asc(questions.position), asc(options.position));
    expect(rows).toEqual([
      { event: "order-delivered", question: "Did your order arrive on time?", option: "Yes" },
      {
        event: "order-delivered",
        question: "Did your order arrive on time?",
        option: "No, it was late",
      },
      { event: "order-delivered", question: "Was anything wrong with your order?", option: "No" },
      {
        event: "order-delivered",
        question: "Was anything wrong with your order?",
        option: "Damaged",
      },
      {
        event: "order-delivered",
        question: "Was anything wrong with your order?",
        option: "Missing items",
      },
      {
        event: "order-delivered",
        question: "Was anything wrong with your order?",
        option: "Wrong item",
      },
    ]);
  });

  it("changes nothing when the example company is already there", async () => {
    await seed(db, dependencies);

    const result = await seed(db, { ...dependencies, generateApiKey: () => "fenix_other-key" });

    expect(result).toEqual({ status: "already-seeded" });
    expect(await db.select().from(companies)).toHaveLength(1);
    expect(await db.select().from(apiKeys)).toHaveLength(1);
    expect(await db.select().from(events)).toHaveLength(1);
  });
});
