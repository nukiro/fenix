import { randomUUIDv7 } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "./database.ts";
import { PostgresCompanyRepository } from "./postgres-company-repository.ts";
import { seed } from "./seed.ts";
import { createTestDatabase, type TestDatabase } from "./test-database.ts";

const createdAt = new Date("2026-12-01T10:00:00Z");

let testDatabase: TestDatabase;
let db: Database;

beforeAll(async () => {
  testDatabase = await createTestDatabase();
  db = testDatabase.db;
  await seed(db, {
    generateApiKey: () => "fenix_test-key",
    generateId: randomUUIDv7,
    now: () => createdAt,
  });
});

afterAll(async () => {
  await testDatabase.drop();
});

describe("PostgresCompanyRepository.findByApiKey", () => {
  it("finds the company that owns the API key", async () => {
    const company = await new PostgresCompanyRepository(db).findByApiKey("fenix_test-key");

    expect(company).toEqual({ id: expect.any(String), createdAt, name: "Example Co" });
  });

  it("returns null for an unknown API key", async () => {
    expect(await new PostgresCompanyRepository(db).findByApiKey("fenix_unknown")).toBeNull();
  });
});
