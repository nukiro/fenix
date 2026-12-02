import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

const id = () => uuid("id").primaryKey().defaultRandom();
const instant = (name: string) => timestamp(name, { withTimezone: true });
const createdAt = () => instant("created_at").notNull().defaultNow();

export const companies = pgTable("companies", {
  id: id(),
  name: text("name").notNull(),
  createdAt: createdAt(),
});

/** Only the SHA-256 hash of each key is stored (HARDENING.md). */
export const apiKeys = pgTable("api_keys", {
  id: id(),
  companyId: uuid("company_id")
    .notNull()
    .references(() => companies.id, { onDelete: "cascade" }),
  keyHash: text("key_hash").notNull().unique(),
  createdAt: createdAt(),
});

export const events = pgTable(
  "events",
  {
    id: id(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    name: text("name").notNull(),
    createdAt: createdAt(),
  },
  (table) => [unique().on(table.companyId, table.key)],
);

export const questions = pgTable(
  "questions",
  {
    id: id(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    position: smallint("position").notNull(),
    text: text("text").notNull(),
  },
  (table) => [
    unique().on(table.eventId, table.position),
    // With the unique position, an event can never hold more than 3 questions.
    check("questions_position_range", sql`${table.position} between 1 and 3`),
  ],
);

export const options = pgTable(
  "options",
  {
    id: id(),
    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    position: smallint("position").notNull(),
    label: text("label").notNull(),
  },
  (table) => [
    unique().on(table.questionId, table.position),
    check("options_position_positive", sql`${table.position} >= 1`),
  ],
);

export const surveys = pgTable("surveys", {
  id: id(),
  eventId: uuid("event_id")
    .notNull()
    .references(() => events.id),
  email: text("email").notNull(),
  occurredAt: instant("occurred_at").notNull(),
  createdAt: createdAt(),
  // Response rate and completion time (hypothesis 1, versions/0.1.0.md).
  sentAt: instant("sent_at"),
  openedAt: instant("opened_at"),
  answeredAt: instant("answered_at"),
});

// Deleting a survey deletes everything the person shared: response, answers, finding links.
export const responses = pgTable("responses", {
  id: id(),
  surveyId: uuid("survey_id")
    .notNull()
    .unique()
    .references(() => surveys.id, { onDelete: "cascade" }),
});

export const answers = pgTable(
  "answers",
  {
    responseId: uuid("response_id")
      .notNull()
      .references(() => responses.id, { onDelete: "cascade" }),
    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id),
    optionId: uuid("option_id")
      .notNull()
      .references(() => options.id),
  },
  (table) => [primaryKey({ columns: [table.responseId, table.questionId] })],
);

export const findings = pgTable("findings", {
  id: id(),
  eventId: uuid("event_id")
    .notNull()
    .references(() => events.id),
  summary: text("summary").notNull(),
  evidence: text("evidence").notNull(),
  // Whether the company found it useful (hypothesis 2); null until it says.
  useful: boolean("useful"),
  createdAt: createdAt(),
});

export const findingResponses = pgTable(
  "finding_responses",
  {
    findingId: uuid("finding_id")
      .notNull()
      .references(() => findings.id, { onDelete: "cascade" }),
    responseId: uuid("response_id")
      .notNull()
      .references(() => responses.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.findingId, table.responseId] })],
);

export const actions = pgTable("actions", {
  id: id(),
  findingId: uuid("finding_id")
    .notNull()
    .unique()
    .references(() => findings.id, { onDelete: "cascade" }),
  text: text("text").notNull(),
  createdAt: createdAt(),
});

export const closures = pgTable("closures", {
  id: id(),
  actionId: uuid("action_id")
    .notNull()
    .unique()
    .references(() => actions.id, { onDelete: "cascade" }),
  closedAt: instant("closed_at").notNull().defaultNow(),
});
