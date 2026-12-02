import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { createDatabase, type Database } from "./database.ts";
import { migrateDatabase } from "./migrate.ts";

// Same server as `compose.yaml`, so `pnpm test` works locally and in CI without extra config.
const LOCAL_DATABASE_URL = "postgres://fenix:fenix@localhost:5432/fenix";

export type TestDatabase = {
  readonly db: Database;
  readonly url: string;
  drop(): Promise<void>;
};

/** A throwaway, migrated database on the local server, so tests never touch development data. */
export const createTestDatabase = async (): Promise<TestDatabase> => {
  const serverUrl = process.env.DATABASE_URL ?? LOCAL_DATABASE_URL;
  const name = `fenix_test_${randomUUID().replaceAll("-", "")}`;
  const admin = postgres(serverUrl, { max: 1, onnotice: () => {} });
  await admin.unsafe(`create database ${name}`);

  const url = new URL(serverUrl);
  url.pathname = `/${name}`;
  const { db, close } = createDatabase(url.toString());
  await migrateDatabase(db);

  return {
    db,
    url: url.toString(),
    drop: async () => {
      await close();
      await admin.unsafe(`drop database ${name}`);
      await admin.end();
    },
  };
};
