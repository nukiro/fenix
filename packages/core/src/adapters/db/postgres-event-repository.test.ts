import { randomUUIDv7 } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "./database.ts";
import { PostgresEventRepository } from "./postgres-event-repository.ts";
import { companies, events } from "./schema.ts";
import { seed } from "./seed.ts";
import { createTestDatabase, type TestDatabase } from "./test-database.ts";

const createdAt = new Date("2026-12-01T10:00:00Z");

let testDatabase: TestDatabase;
let db: Database;
let companyId: string;

beforeAll(async () => {
  testDatabase = await createTestDatabase();
  db = testDatabase.db;
  await seed(db, {
    generateApiKey: () => "fenix_test-key",
    generateId: randomUUIDv7,
    now: () => createdAt,
  });
  const [company] = await db
    .select({ id: companies.id })
    .from(companies)
    .where(eq(companies.name, "Example Co"));
  if (!company) throw new Error("seed company missing");
  companyId = company.id;
});

afterAll(async () => {
  await testDatabase.drop();
});

describe("PostgresEventRepository.findByKey", () => {
  it("finds the company's event with its questions and options in order", async () => {
    const event = await new PostgresEventRepository(db).findByKey(companyId, "order-delivered");

    expect(event).toEqual({
      id: expect.any(String),
      createdAt,
      companyId,
      key: "order-delivered",
      name: "Order delivered",
      questions: [
        {
          id: expect.any(String),
          text: "Did your order arrive on time?",
          options: [
            { id: expect.any(String), label: "Yes" },
            { id: expect.any(String), label: "No, it was late" },
          ],
        },
        {
          id: expect.any(String),
          text: "Was anything wrong with your order?",
          options: [
            { id: expect.any(String), label: "No" },
            { id: expect.any(String), label: "Damaged" },
            { id: expect.any(String), label: "Missing items" },
            { id: expect.any(String), label: "Wrong item" },
          ],
        },
      ],
    });
  });

  it("returns null for a key the company doesn't have", async () => {
    expect(await new PostgresEventRepository(db).findByKey(companyId, "unknown")).toBeNull();
  });

  it("never returns another company's event", async () => {
    const [other] = await db.insert(companies).values({ name: "Other Co" }).returning();
    if (!other) throw new Error("company not inserted");
    await db.insert(events).values({ companyId: other.id, key: "other-event", name: "Other" });

    expect(await new PostgresEventRepository(db).findByKey(companyId, "other-event")).toBeNull();
  });
});
