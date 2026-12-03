import { Survey } from "../domain/survey.ts";
import type { CompanyRepository } from "../ports/company-repository.ts";
import type { EmailSender } from "../ports/email-sender.ts";
import type { EventRepository } from "../ports/event-repository.ts";
import type { SurveyRepository } from "../ports/survey-repository.ts";
import { composeSurveyEmail } from "./survey-email.ts";

export type SendSurveyInput = {
  readonly apiKey: string;
  readonly eventKey: string;
  readonly email: string;
  readonly occurredAt: Date;
};

export type SendSurveyError =
  | "invalid-api-key"
  | "event-not-found"
  | "window-passed"
  | "occurred-in-future"
  | "send-failed";

export type SendSurveyResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly error: SendSurveyError };

export type SendSurvey = (input: SendSurveyInput) => Promise<SendSurveyResult>;

/** The token goes in the link; only its hash is stored (HARDENING.md, Survey links). */
export type LinkToken = {
  readonly token: string;
  readonly tokenHash: string;
};

export type SendSurveyDependencies = {
  readonly companies: CompanyRepository;
  readonly events: EventRepository;
  readonly surveys: SurveyRepository;
  readonly emailSender: EmailSender;
  readonly now: () => Date;
  readonly generateId: () => string;
  readonly generateLinkToken: () => LinkToken;
  /** Public base URL of the web app, where the survey link points. */
  readonly appUrl: string;
};

/**
 * A company tells fenix a person lived one of its events: fenix creates the survey and
 * emails the person its link right away. No retries: if the email fails, the survey stays unsent.
 */
export const createSendSurvey =
  (dependencies: SendSurveyDependencies): SendSurvey =>
  async (input) => {
    const company = await dependencies.companies.findByApiKey(input.apiKey);
    if (!company) return { ok: false, error: "invalid-api-key" };

    const event = await dependencies.events.findByKey(company.id, input.eventKey);
    if (!event) return { ok: false, error: "event-not-found" };

    // Companies usually send an event as it happens, but it can arrive late: their service
    // queues it and it goes out minutes or hours later, our API was down and they retry later,
    // or they send events in batches (e.g. every hour). So the link's 7 days count from when
    // the person lived the event (`occurredAt`), not from when fenix receives it. That date
    // comes from outside: one in the future would be an event not lived yet, and a link that
    // outlives 7 days.
    const now = dependencies.now();
    if (Survey.isInFuture(input.occurredAt, now)) return { ok: false, error: "occurred-in-future" };
    const expiresAt = Survey.expiresAt(input.occurredAt);
    if (now >= expiresAt) return { ok: false, error: "window-passed" };

    const { token, tokenHash } = dependencies.generateLinkToken();
    const survey: Survey = {
      id: dependencies.generateId(),
      createdAt: now,
      eventId: event.id,
      email: input.email,
      occurredAt: input.occurredAt,
      tokenHash,
      expiresAt,
      sentAt: null,
      openedAt: null,
      answeredAt: null,
    };
    await dependencies.surveys.save(survey);

    const email = composeSurveyEmail({
      to: input.email,
      companyName: company.name,
      eventName: event.name,
      questionCount: event.questions.length,
      link: `${dependencies.appUrl.replace(/\/+$/, "")}/s/${token}`,
      expiresAt,
    });
    try {
      await dependencies.emailSender.send(email);
    } catch {
      return { ok: false, error: "send-failed" };
    }

    await dependencies.surveys.markSent(survey.id, dependencies.now());
    return { ok: true };
  };
