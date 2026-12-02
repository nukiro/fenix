import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Survey } from "../../domain/survey.ts";
import type { Database } from "./database.ts";
import { PostgresSurveyRepository } from "./postgres-survey-repository.ts";
import { companies, events, surveys } from "./schema.ts";
import { createTestDatabase, type TestDatabase } from "./test-database.ts";

let testDatabase: TestDatabase;
let db: Database;
let eventId: string;

beforeAll(async () => {
  testDatabase = await createTestDatabase();
  db = testDatabase.db;
  const [company] = await db.insert(companies).values({ name: "Example Co" }).returning();
  if (!company) throw new Error("company not inserted");
  const [event] = await db
    .insert(events)
    .values({ companyId: company.id, key: "order-delivered", name: "Order delivered" })
    .returning();
  if (!event) throw new Error("event not inserted");
  eventId = event.id;
});

afterAll(async () => {
  await testDatabase.drop();
});

const survey = (id: string, tokenHash: string): Survey => ({
  id,
  createdAt: new Date("2026-12-02T09:00:00Z"),
  eventId,
  email: "person@example.com",
  occurredAt: new Date("2026-12-01T10:00:00Z"),
  tokenHash,
  expiresAt: new Date("2026-12-08T10:00:00Z"),
  sentAt: null,
  openedAt: null,
  answeredAt: null,
});

const stored = async (id: string) => {
  const [row] = await db.select().from(surveys).where(eq(surveys.id, id));
  return row;
};

describe("PostgresSurveyRepository", () => {
  it("saves a survey with its token hash and expiry", async () => {
    const unsent = survey("019a0000-0000-7000-8000-000000000001", "a".repeat(64));

    await new PostgresSurveyRepository(db).save(unsent);

    expect(await stored(unsent.id)).toEqual(unsent);
  });

  it("records when a survey was sent", async () => {
    const repository = new PostgresSurveyRepository(db);
    const unsent = survey("019a0000-0000-7000-8000-000000000002", "b".repeat(64));
    const sentAt = new Date("2026-12-02T09:00:01Z");
    await repository.save(unsent);

    await repository.markSent(unsent.id, sentAt);

    expect(await stored(unsent.id)).toEqual({ ...unsent, sentAt });
  });
});
