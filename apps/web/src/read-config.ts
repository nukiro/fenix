import { readDatabaseUrl } from "@fenix/core/adapters/db/read-database-url.ts";

export type Config = {
  readonly databaseUrl: string;
  /** Null: survey emails are printed to the console instead of sent. */
  readonly resendApiKey: string | null;
  readonly emailFrom: string;
  /** Public base URL of the web app, used in survey links. */
  readonly appUrl: string;
};

type Env = Readonly<Record<string, string | undefined>>;

const isHttpUrl = (value: string): boolean =>
  URL.canParse(value) && ["http:", "https:"].includes(new URL(value).protocol);

/** Reads and validates the web app config once, in the composition root (STACK.md, Config). */
export const readConfig = (env: Env): Config => {
  const databaseUrl = readDatabaseUrl(env);

  const resendApiKey = env.RESEND_API_KEY || null;
  if (!resendApiKey && env.NODE_ENV === "production") {
    // The console sender would silently drop every survey email.
    throw new Error("RESEND_API_KEY is required in production (STACK.md, Email).");
  }

  const emailFrom = env.EMAIL_FROM;
  if (!emailFrom) {
    throw new Error("EMAIL_FROM is missing. Copy .env.example to .env (STACK.md, Config).");
  }

  const appUrl = env.PUBLIC_APP_URL;
  if (!appUrl || !isHttpUrl(appUrl)) {
    throw new Error(
      "PUBLIC_APP_URL is missing or invalid: it must be an http(s) URL (STACK.md, Config).",
    );
  }

  return { databaseUrl, resendApiKey, emailFrom, appUrl };
};
