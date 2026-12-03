import { beforeEach, describe, expect, it } from "vitest";
import type { Company } from "../domain/company.ts";
import type { Event } from "../domain/event.ts";
import type { Survey } from "../domain/survey.ts";
import type { CompanyRepository } from "../ports/company-repository.ts";
import type { Email, EmailSender } from "../ports/email-sender.ts";
import type { EventRepository } from "../ports/event-repository.ts";
import type { SurveyRepository } from "../ports/survey-repository.ts";
import { createSendSurvey, type SendSurveyInput } from "./send-survey.ts";

const API_KEY = "fenix_example-key";
const NOW = new Date("2026-12-02T09:00:00Z");

const company: Company = { id: "company-1", createdAt: NOW, name: "Example Co" };
const otherCompany: Company = { id: "company-2", createdAt: NOW, name: "Other Co" };

const event = (companyId: string, key: string): Event => ({
  id: `${companyId}-${key}`,
  createdAt: NOW,
  companyId,
  key,
  name: "Order delivered",
  questions: [
    {
      id: "q1",
      text: "Did your order arrive on time?",
      options: [
        { id: "yes", label: "Yes" },
        { id: "late", label: "No, it was late" },
      ],
    },
    {
      id: "q2",
      text: "Was anything wrong with your order?",
      options: [
        { id: "no", label: "No" },
        { id: "damaged", label: "Damaged" },
      ],
    },
  ],
});

class InMemoryCompanyRepository implements CompanyRepository {
  readonly byApiKey: ReadonlyMap<string, Company>;

  constructor(byApiKey: ReadonlyMap<string, Company>) {
    this.byApiKey = byApiKey;
  }

  async findByApiKey(apiKey: string): Promise<Company | null> {
    return this.byApiKey.get(apiKey) ?? null;
  }
}

class InMemoryEventRepository implements EventRepository {
  readonly stored: readonly Event[];

  constructor(stored: readonly Event[]) {
    this.stored = stored;
  }

  async findByKey(companyId: string, key: string): Promise<Event | null> {
    return this.stored.find((event) => event.companyId === companyId && event.key === key) ?? null;
  }
}

class InMemorySurveyRepository implements SurveyRepository {
  readonly stored = new Map<string, Survey>();

  async save(survey: Survey): Promise<void> {
    this.stored.set(survey.id, survey);
  }

  async markSent(surveyId: string, sentAt: Date): Promise<void> {
    const survey = this.stored.get(surveyId);
    if (survey) this.stored.set(surveyId, { ...survey, sentAt });
  }
}

class InMemoryEmailSender implements EmailSender {
  readonly sent: Email[] = [];

  async send(email: Email): Promise<void> {
    this.sent.push(email);
  }
}

class FailingEmailSender implements EmailSender {
  async send(): Promise<void> {
    throw new Error("Email provider is down");
  }
}

let surveys: InMemorySurveyRepository;
let emailSender: InMemoryEmailSender;

const dependencies = (overrides: { emailSender?: EmailSender } = {}) => ({
  companies: new InMemoryCompanyRepository(
    new Map([
      [API_KEY, company],
      ["fenix_other-key", otherCompany],
    ]),
  ),
  events: new InMemoryEventRepository([
    event(company.id, "order-delivered"),
    event(otherCompany.id, "other-event"),
  ]),
  surveys,
  emailSender: overrides.emailSender ?? emailSender,
  now: () => NOW,
  generateId: () => "survey-1",
  generateLinkToken: () => ({ token: "token-1", tokenHash: "hash-of-token-1" }),
  appUrl: "http://localhost:3000/",
});

const input: SendSurveyInput = {
  apiKey: API_KEY,
  eventKey: "order-delivered",
  email: "person@example.com",
  occurredAt: new Date("2026-12-01T10:00:00Z"),
};

beforeEach(() => {
  surveys = new InMemorySurveyRepository();
  emailSender = new InMemoryEmailSender();
});

describe("sendSurvey", () => {
  it("emails the person a link to the survey", async () => {
    const sendSurvey = createSendSurvey(dependencies());

    const result = await sendSurvey(input);

    expect(result).toEqual({ ok: true });
    expect(emailSender.sent).toEqual([
      expect.objectContaining({
        to: "person@example.com",
        subject: 'Quick question about "Order delivered" at Example Co',
        text: expect.stringContaining("http://localhost:3000/s/token-1"),
      }),
    ]);
  });

  it("stores the survey with the token's hash, its expiry and when it was sent", async () => {
    await createSendSurvey(dependencies())(input);

    expect([...surveys.stored.values()]).toEqual([
      {
        id: "survey-1",
        createdAt: NOW,
        eventId: "company-1-order-delivered",
        email: "person@example.com",
        occurredAt: new Date("2026-12-01T10:00:00Z"),
        tokenHash: "hash-of-token-1",
        expiresAt: new Date("2026-12-08T10:00:00Z"),
        sentAt: NOW,
        openedAt: null,
        answeredAt: null,
      },
    ]);
  });

  it("rejects an unknown API key", async () => {
    const result = await createSendSurvey(dependencies())({ ...input, apiKey: "fenix_unknown" });

    expect(result).toEqual({ ok: false, error: "invalid-api-key" });
    expect(surveys.stored.size).toBe(0);
    expect(emailSender.sent).toEqual([]);
  });

  it("rejects an event the company doesn't have", async () => {
    const result = await createSendSurvey(dependencies())({ ...input, eventKey: "unknown" });

    expect(result).toEqual({ ok: false, error: "event-not-found" });
    expect(surveys.stored.size).toBe(0);
    expect(emailSender.sent).toEqual([]);
  });

  it("never finds another company's event", async () => {
    const result = await createSendSurvey(dependencies())({ ...input, eventKey: "other-event" });

    expect(result).toEqual({ ok: false, error: "event-not-found" });
  });

  it("rejects an event whose survey window already passed", async () => {
    const result = await createSendSurvey(dependencies())({
      ...input,
      occurredAt: new Date("2026-11-25T09:00:00Z"),
    });

    expect(result).toEqual({ ok: false, error: "window-passed" });
    expect(surveys.stored.size).toBe(0);
    expect(emailSender.sent).toEqual([]);
  });

  it("rejects an event dated in the future", async () => {
    const result = await createSendSurvey(dependencies())({
      ...input,
      occurredAt: new Date("2099-01-01T00:00:00Z"),
    });

    expect(result).toEqual({ ok: false, error: "occurred-in-future" });
    expect(surveys.stored.size).toBe(0);
    expect(emailSender.sent).toEqual([]);
  });

  it("accepts an event a few minutes ahead, from a company clock that runs fast", async () => {
    const result = await createSendSurvey(dependencies())({
      ...input,
      occurredAt: new Date("2026-12-02T09:04:00Z"),
    });

    expect(result).toEqual({ ok: true });
  });

  it("keeps the survey unsent when the email fails", async () => {
    const sendSurvey = createSendSurvey(dependencies({ emailSender: new FailingEmailSender() }));

    const result = await sendSurvey(input);

    expect(result).toEqual({ ok: false, error: "send-failed" });
    expect(surveys.stored.get("survey-1")).toMatchObject({ sentAt: null });
  });
});
