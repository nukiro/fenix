import { describe, expect, it } from "vitest";
import type { Email } from "../../ports/email-sender.ts";
import { ResendEmailSender } from "./resend-email-sender.ts";

const email: Email = {
  to: "person@example.com",
  subject: "Quick question",
  text: "Plain text",
  html: "<p>HTML</p>",
};

type Request = { readonly url: string; readonly init: RequestInit | undefined };

const fakeFetch = (status: number) => {
  const requests: Request[] = [];
  const fetch = async (url: string | URL | globalThis.Request, init?: RequestInit) => {
    requests.push({ url: String(url), init });
    return new Response(JSON.stringify({ id: "email-1" }), { status });
  };
  return { fetch, requests };
};

const sender = (fetch: typeof globalThis.fetch) =>
  new ResendEmailSender({ apiKey: "re_test", from: "fenix <surveys@example.com>", fetch });

describe("ResendEmailSender", () => {
  it("sends the email through Resend's HTTP API", async () => {
    const { fetch, requests } = fakeFetch(200);

    await sender(fetch).send(email);

    expect(requests).toEqual([
      {
        url: "https://api.resend.com/emails",
        init: {
          method: "POST",
          headers: { Authorization: "Bearer re_test", "Content-Type": "application/json" },
          body: JSON.stringify({
            from: "fenix <surveys@example.com>",
            to: ["person@example.com"],
            subject: "Quick question",
            text: "Plain text",
            html: "<p>HTML</p>",
          }),
        },
      },
    ]);
  });

  it("fails when Resend doesn't accept the email", async () => {
    const { fetch } = fakeFetch(422);

    await expect(sender(fetch).send(email)).rejects.toThrow(/Resend rejected the email: 422/);
  });
});
