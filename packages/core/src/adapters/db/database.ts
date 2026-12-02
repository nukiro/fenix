import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema.ts";

export type Database = PostgresJsDatabase<typeof schema>;

export type DatabaseConnection = {
  readonly db: Database;
  close(): Promise<void>;
};

export const createDatabase = (url: string): DatabaseConnection => {
  const client = postgres(url, { onnotice: () => {} });
  return {
    db: drizzle(client, { schema }),
    close: () => client.end(),
  };
};
