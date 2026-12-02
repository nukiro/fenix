import { randomUUIDv7 } from "node:crypto";
import { createDatabase, type Database } from "@fenix/core/adapters/db/database.ts";
import { generateLinkToken } from "@fenix/core/adapters/db/link-token.ts";
import { PostgresCompanyRepository } from "@fenix/core/adapters/db/postgres-company-repository.ts";
import { PostgresEventRepository } from "@fenix/core/adapters/db/postgres-event-repository.ts";
import { PostgresSurveyRepository } from "@fenix/core/adapters/db/postgres-survey-repository.ts";
import { ConsoleEmailSender } from "@fenix/core/adapters/email/console-email-sender.ts";
import { ResendEmailSender } from "@fenix/core/adapters/email/resend-email-sender.ts";
import type { EmailSender } from "@fenix/core/ports/email-sender.ts";
import { createSendSurvey, type SendSurvey } from "@fenix/core/use-cases/send-survey.ts";
import { type Config, readConfig } from "./read-config.ts";

export type Runtime = {
  readonly db: Database;
  readonly fetch: typeof fetch;
  readonly log: (message: string) => void;
};

const createEmailSender = (config: Config, runtime: Runtime): EmailSender =>
  config.resendApiKey
    ? new ResendEmailSender({
        apiKey: config.resendApiKey,
        from: config.emailFrom,
        fetch: runtime.fetch,
      })
    : new ConsoleEmailSender({ log: runtime.log });

/** Wires the adapters into the send-survey use case (CONVENTIONS.md, composition root). */
export const composeSendSurvey = (config: Config, runtime: Runtime): SendSurvey =>
  createSendSurvey({
    companies: new PostgresCompanyRepository(runtime.db),
    events: new PostgresEventRepository(runtime.db),
    surveys: new PostgresSurveyRepository(runtime.db),
    emailSender: createEmailSender(config, runtime),
    now: () => new Date(),
    generateId: randomUUIDv7,
    generateLinkToken,
    appUrl: config.appUrl,
  });

// One connection pool per server process, created on first use: the only state in the app.
let sendSurvey: SendSurvey | undefined;

export const getSendSurvey = (): SendSurvey => {
  if (!sendSurvey) {
    const config = readConfig(process.env);
    sendSurvey = composeSendSurvey(config, {
      db: createDatabase(config.databaseUrl).db,
      fetch: globalThis.fetch,
      log: console.log,
    });
  }
  return sendSurvey;
};
