// Entry point for `pnpm db:migrate`: applies the migrations to DATABASE_URL.
import { createDatabase } from "../src/adapters/db/database.ts";
import { migrateDatabase } from "../src/adapters/db/migrate.ts";
import { readDatabaseUrl } from "../src/adapters/db/read-database-url.ts";

const { db, close } = createDatabase(readDatabaseUrl(process.env));
try {
  await migrateDatabase(db);
  console.log("Migrations applied.");
} finally {
  await close();
}
