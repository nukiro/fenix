/** Reads and validates DATABASE_URL once, at the entry point (CONVENTIONS.md). */
export const readDatabaseUrl = (env: Readonly<Record<string, string | undefined>>): string => {
  const url = env.DATABASE_URL;
  if (!url || !URL.canParse(url)) {
    throw new Error("DATABASE_URL is missing or invalid. Copy .env.example to .env (STACK.md).");
  }
  return url;
};
