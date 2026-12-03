import type { Email } from "../ports/email-sender.ts";

export type SurveyEmailDetails = {
  readonly to: string;
  readonly companyName: string;
  readonly eventName: string;
  readonly questionCount: number;
  readonly link: string;
  readonly expiresAt: Date;
};

const HTML_ESCAPES: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

// Company and event names are company-defined: they must never become markup.
const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (character) => HTML_ESCAPES[character] ?? character);

const formatDate = (date: Date): string =>
  date.toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" });

export const composeSurveyEmail = (details: SurveyEmailDetails): Email => {
  const questions = details.questionCount === 1 ? "question" : "questions";
  const lines = {
    intro: `You recently had "${details.eventName}" with ${details.companyName}.`,
    ask: `Answer ${details.questionCount} quick ${questions}: it takes a few seconds.`,
    promise: `${details.companyName} will never know it was you. This link expires on ${formatDate(details.expiresAt)}.`,
  };

  return {
    to: details.to,
    subject: `Quick question about "${details.eventName}" at ${details.companyName}`,
    text: [lines.intro, lines.ask, "", details.link, "", lines.promise].join("\n"),
    html: [
      `<p>${escapeHtml(lines.intro)}</p>`,
      `<p>${escapeHtml(lines.ask)}</p>`,
      `<p><a href="${escapeHtml(details.link)}">Answer the survey</a></p>`,
      `<p>${escapeHtml(lines.promise)}</p>`,
    ].join("\n"),
  };
};
