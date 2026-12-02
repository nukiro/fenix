import { describe, expect, it } from "vitest";
import { ConsoleEmailSender } from "./console-email-sender.ts";

describe("ConsoleEmailSender", () => {
  it("prints the email instead of sending it", async () => {
    const printed: string[] = [];
    const sender = new ConsoleEmailSender({ log: (message) => printed.push(message) });

    await sender.send({
      to: "person@example.com",
      subject: "Quick question",
      text: "Plain text with a link",
      html: "<p>HTML</p>",
    });

    expect(printed).toEqual([
      [
        "Email not sent (no RESEND_API_KEY): printed here instead.",
        "To: person@example.com",
        "Subject: Quick question",
        "",
        "Plain text with a link",
      ].join("\n"),
    ]);
  });
});
