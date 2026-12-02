import { describe, expect, it } from "vitest";
import { composeSurveyEmail } from "./survey-email.ts";

const details = {
  to: "person@example.com",
  companyName: "Example Co",
  eventName: "Order delivered",
  questionCount: 2,
  link: "http://localhost:3000/s/token-1",
  expiresAt: new Date("2026-12-08T10:00:00Z"),
};

describe("composeSurveyEmail", () => {
  it("asks about the event the person lived, with the link and its expiry", () => {
    expect(composeSurveyEmail(details)).toEqual({
      to: "person@example.com",
      subject: 'Quick question about "Order delivered" at Example Co',
      text: [
        'You recently had "Order delivered" with Example Co.',
        "Answer 2 quick questions: it takes a few seconds.",
        "",
        "http://localhost:3000/s/token-1",
        "",
        "Example Co will never know it was you. This link expires on December 8, 2026.",
      ].join("\n"),
      html: [
        "<p>You recently had &quot;Order delivered&quot; with Example Co.</p>",
        "<p>Answer 2 quick questions: it takes a few seconds.</p>",
        '<p><a href="http://localhost:3000/s/token-1">Answer the survey</a></p>',
        "<p>Example Co will never know it was you. This link expires on December 8, 2026.</p>",
      ].join("\n"),
    });
  });

  it("says question, not questions, when there is only one", () => {
    const email = composeSurveyEmail({ ...details, questionCount: 1 });

    expect(email.text).toContain("Answer 1 quick question: it takes a few seconds.");
  });

  it("escapes company-defined names in the HTML", () => {
    const email = composeSurveyEmail({
      ...details,
      companyName: "A&B <Shop>",
      eventName: "It's \"done\"",
    });

    expect(email.html).toContain(
      "<p>You recently had &quot;It&#39;s &quot;done&quot;&quot; with A&amp;B &lt;Shop&gt;.</p>",
    );
    expect(email.html).not.toContain("<Shop>");
  });
});
