// Entry point for `pnpm db:seed`: loads the example company, API key and event into DATABASE_URL.
import { randomUUIDv7 } from "node:crypto";
import { generateApiKey } from "../src/adapters/db/api-key.ts";
import { createDatabase } from "../src/adapters/db/database.ts";
import { readDatabaseUrl } from "../src/adapters/db/read-database-url.ts";
import { seed } from "../src/adapters/db/seed.ts";

const { db, close } = createDatabase(readDatabaseUrl(process.env));
try {
  const result = await seed(db, {
    generateApiKey,
    generateId: randomUUIDv7,
    now: () => new Date(),
  });
  if (result.status === "seeded") {
    console.log("Seeded Example Co and its order-delivered event.");
    console.log(`API key (shown only once): ${result.apiKey}`);
  } else {
    console.log("Already seeded: nothing changed. Start over with `podman compose down -v`.");
  }
} finally {
  await close();
}
