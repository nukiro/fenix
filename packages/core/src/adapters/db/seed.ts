import { eq } from "drizzle-orm";
import { Event } from "../../domain/event.ts";
import { hashApiKey } from "./api-key.ts";
import type { Database } from "./database.ts";
import { apiKeys, companies, events, options, questions } from "./schema.ts";

const EXAMPLE_COMPANY = "Example Co";

export type SeedDependencies = {
  readonly generateApiKey: () => string;
  readonly generateId: () => string;
  readonly now: () => Date;
};

export type SeedResult =
  | { readonly status: "seeded"; readonly apiKey: string }
  | { readonly status: "already-seeded" };

const exampleEvent = (companyId: string, createdAt: Date, generateId: () => string): Event => {
  const option = (label: string) => ({ id: generateId(), label });
  const event: Event = {
    id: generateId(),
    createdAt,
    companyId,
    key: "order-delivered",
    name: "Order delivered",
    questions: [
      {
        id: generateId(),
        text: "Did your order arrive on time?",
        options: [option("Yes"), option("No, it was late")],
      },
      {
        id: generateId(),
        text: "Was anything wrong with your order?",
        options: [option("No"), option("Damaged"), option("Missing items"), option("Wrong item")],
      },
    ],
  };
  const result = Event.validate(event);
  if (!result.ok) throw new Error(`Invalid example event: ${result.error}`);
  return event;
};

/**
 * Loads one example company with its API key and one example event with its questions.
 * In 0.1.0 companies and events are created only this way. Meant for an empty database.
 */
export const seed = async (db: Database, dependencies: SeedDependencies): Promise<SeedResult> => {
  const existing = await db
    .select({ id: companies.id })
    .from(companies)
    .where(eq(companies.name, EXAMPLE_COMPANY));
  if (existing.length > 0) return { status: "already-seeded" };

  const createdAt = dependencies.now();
  const companyId = dependencies.generateId();
  const event = exampleEvent(companyId, createdAt, dependencies.generateId);
  const apiKey = dependencies.generateApiKey();

  await db.transaction(async (tx) => {
    await tx.insert(companies).values({ id: companyId, createdAt, name: EXAMPLE_COMPANY });
    await tx
      .insert(apiKeys)
      .values({ id: dependencies.generateId(), createdAt, companyId, keyHash: hashApiKey(apiKey) });
    await tx.insert(events).values({
      id: event.id,
      createdAt: event.createdAt,
      companyId,
      key: event.key,
      name: event.name,
    });
    await tx.insert(questions).values(
      event.questions.map((question, index) => ({
        id: question.id,
        eventId: event.id,
        position: index + 1,
        text: question.text,
      })),
    );
    await tx.insert(options).values(
      event.questions.flatMap((question) =>
        question.options.map((option, index) => ({
          id: option.id,
          questionId: question.id,
          position: index + 1,
          label: option.label,
        })),
      ),
    );
  });

  return { status: "seeded", apiKey };
};
