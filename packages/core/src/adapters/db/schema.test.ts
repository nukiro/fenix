import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "./database.ts";
import {
  actions,
  answers,
  apiKeys,
  closures,
  companies,
  events,
  findingResponses,
  findings,
  options,
  questions,
  responses,
  surveys,
} from "./schema.ts";
import { createTestDatabase, type TestDatabase } from "./test-database.ts";

const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const CHECK_VIOLATION = "23514";
const UNIQUE_VIOLATION = "23505";

let testDatabase: TestDatabase;
let db: Database;

beforeAll(async () => {
  testDatabase = await createTestDatabase();
  db = testDatabase.db;
});

afterAll(async () => {
  await testDatabase.drop();
});

const insertEvent = async () => {
  const [company] = await db.insert(companies).values({ name: "Example Co" }).returning();
  if (!company) throw new Error("company not inserted");
  const [event] = await db
    .insert(events)
    .values({ companyId: company.id, key: "order-delivered", name: "Order delivered" })
    .returning();
  if (!event) throw new Error("event not inserted");
  const [question] = await db
    .insert(questions)
    .values({ eventId: event.id, position: 1, text: "Did your order arrive on time?" })
    .returning();
  if (!question) throw new Error("question not inserted");
  const [yes, late] = await db
    .insert(options)
    .values([
      { questionId: question.id, position: 1, label: "Yes" },
      { questionId: question.id, position: 2, label: "No, it was late" },
    ])
    .returning();
  if (!yes || !late) throw new Error("options not inserted");
  return { company, event, question, yes, late };
};

const surveyOf = (eventId: string, tokenHash: string = randomUUID()) => ({
  eventId,
  email: "person@example.com",
  occurredAt: new Date("2026-12-01T10:00:00Z"),
  tokenHash,
  expiresAt: new Date("2026-12-08T10:00:00Z"),
});

const insertAnsweredSurvey = async () => {
  const fixture = await insertEvent();
  const [survey] = await db.insert(surveys).values(surveyOf(fixture.event.id)).returning();
  if (!survey) throw new Error("survey not inserted");
  const [response] = await db.insert(responses).values({ surveyId: survey.id }).returning();
  if (!response) throw new Error("response not inserted");
  await db.insert(answers).values({
    responseId: response.id,
    questionId: fixture.question.id,
    optionId: fixture.late.id,
  });
  return { ...fixture, survey, response };
};

describe("database schema", () => {
  it("names tables after their owner when they live and die with it", async () => {
    const rows = await db.execute<{ table_name: string }>(
      sql`select table_name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE' order by table_name`,
    );

    expect(rows.map((row) => row.table_name)).toEqual([
      "actions",
      "closures",
      "companies",
      "company_api_keys",
      "event_question_options",
      "event_questions",
      "events",
      "finding_responses",
      "findings",
      "response_answers",
      "responses",
      "surveys",
    ]);
  });

  it("gives entities a time-ordered UUID v7 and a creation time", async () => {
    const { company, event, response } = await insertAnsweredSurvey();
    const [finding] = await db
      .insert(findings)
      .values({ eventId: event.id, summary: "Late deliveries", evidence: "1 of 1 said late" })
      .returning();
    if (!finding) throw new Error("finding not inserted");
    const [action] = await db
      .insert(actions)
      .values({ findingId: finding.id, text: "New courier" })
      .returning();
    if (!action) throw new Error("action not inserted");
    const [closure] = await db.insert(closures).values({ actionId: action.id }).returning();

    for (const entity of [company, event, response, finding, action, closure]) {
      expect(entity?.id).toMatch(UUID_V7);
      expect(entity?.createdAt).toBeInstanceOf(Date);
    }
  });

  it("stores a company's API key as a hash", async () => {
    const { company } = await insertEvent();

    await db.insert(apiKeys).values({ companyId: company.id, keyHash: "a".repeat(64) });

    const stored = await db.select().from(apiKeys).where(eq(apiKeys.companyId, company.id));
    expect(stored).toEqual([expect.objectContaining({ keyHash: "a".repeat(64) })]);
  });

  it("stores an event with its questions and options", async () => {
    const { event } = await insertEvent();

    const rows = await db
      .select({ question: questions.text, option: options.label })
      .from(questions)
      .innerJoin(options, eq(options.questionId, questions.id))
      .where(eq(questions.eventId, event.id))
      .orderBy(options.position);

    expect(rows).toEqual([
      { question: "Did your order arrive on time?", option: "Yes" },
      { question: "Did your order arrive on time?", option: "No, it was late" },
    ]);
  });

  it("rejects more than 3 questions per event", async () => {
    const { event } = await insertEvent();

    await expect(
      db.insert(questions).values({ eventId: event.id, position: 4, text: "One too many" }),
    ).rejects.toMatchObject({ cause: { code: CHECK_VIOLATION } });
  });

  it("rejects two surveys with the same link token hash", async () => {
    const { event } = await insertEvent();
    await db.insert(surveys).values(surveyOf(event.id, "c".repeat(64)));

    await expect(
      db.insert(surveys).values(surveyOf(event.id, "c".repeat(64))),
    ).rejects.toMatchObject({ cause: { code: UNIQUE_VIOLATION } });
  });

  it("stores when a survey was sent, opened and answered", async () => {
    const { survey } = await insertAnsweredSurvey();
    const sentAt = new Date("2026-12-01T10:01:00Z");
    const openedAt = new Date("2026-12-01T11:00:00Z");
    const answeredAt = new Date("2026-12-01T11:00:20Z");

    await db.update(surveys).set({ sentAt, openedAt, answeredAt }).where(eq(surveys.id, survey.id));

    const [stored] = await db.select().from(surveys).where(eq(surveys.id, survey.id));
    expect(stored).toMatchObject({ sentAt, openedAt, answeredAt });
  });

  it("links a finding to its responses, its useful mark, its action and its closure", async () => {
    const { event, response } = await insertAnsweredSurvey();
    const [finding] = await db
      .insert(findings)
      .values({ eventId: event.id, summary: "Late deliveries", evidence: "1 of 1 said late" })
      .returning();
    if (!finding) throw new Error("finding not inserted");
    await db.insert(findingResponses).values({ findingId: finding.id, responseId: response.id });
    await db.update(findings).set({ useful: true }).where(eq(findings.id, finding.id));
    const [action] = await db
      .insert(actions)
      .values({ findingId: finding.id, text: "New courier" })
      .returning();
    if (!action) throw new Error("action not inserted");
    await db.insert(closures).values({ actionId: action.id });

    const rows = await db
      .select({
        useful: findings.useful,
        responseId: findingResponses.responseId,
        action: actions.text,
      })
      .from(findings)
      .innerJoin(findingResponses, eq(findingResponses.findingId, findings.id))
      .innerJoin(actions, eq(actions.findingId, findings.id))
      .innerJoin(closures, eq(closures.actionId, actions.id))
      .where(eq(findings.id, finding.id));
    expect(rows).toEqual([{ useful: true, responseId: response.id, action: "New courier" }]);
  });

  it("allows one action per finding", async () => {
    const { event } = await insertEvent();
    const [finding] = await db
      .insert(findings)
      .values({ eventId: event.id, summary: "Late deliveries", evidence: "Most said late" })
      .returning();
    if (!finding) throw new Error("finding not inserted");
    await db.insert(actions).values({ findingId: finding.id, text: "New courier" });

    await expect(
      db.insert(actions).values({ findingId: finding.id, text: "Another one" }),
    ).rejects.toMatchObject({ cause: { code: UNIQUE_VIOLATION } });
  });

  it("deletes a survey's response, answers and finding links with the survey", async () => {
    const { event, survey, response } = await insertAnsweredSurvey();
    const [finding] = await db
      .insert(findings)
      .values({ eventId: event.id, summary: "Late deliveries", evidence: "1 of 1 said late" })
      .returning();
    if (!finding) throw new Error("finding not inserted");
    await db.insert(findingResponses).values({ findingId: finding.id, responseId: response.id });

    await db.delete(surveys).where(eq(surveys.id, survey.id));

    expect(await db.select().from(responses).where(eq(responses.id, response.id))).toEqual([]);
    expect(await db.select().from(answers).where(eq(answers.responseId, response.id))).toEqual([]);
    expect(
      await db.select().from(findingResponses).where(eq(findingResponses.findingId, finding.id)),
    ).toEqual([]);
  });
});
