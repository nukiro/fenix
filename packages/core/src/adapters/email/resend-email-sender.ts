import type { Email, EmailSender } from "../../ports/email-sender.ts";

// The one outbound call fenix makes (HARDENING.md, Outbound calls).
const RESEND_EMAILS_URL = "https://api.resend.com/emails";

export type ResendEmailSenderConfig = {
  readonly apiKey: string;
  /** Sender, e.g. `fenix <surveys@example.com>`. */
  readonly from: string;
  readonly fetch: typeof fetch;
};

/** Sends through Resend's HTTP API with `fetch`: no SDK (STACK.md, Email). */
export class ResendEmailSender implements EmailSender {
  readonly #config: ResendEmailSenderConfig;

  constructor(config: ResendEmailSenderConfig) {
    this.#config = config;
  }

  async send(email: Email): Promise<void> {
    const response = await this.#config.fetch(RESEND_EMAILS_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.#config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: this.#config.from,
        to: [email.to],
        subject: email.subject,
        text: email.text,
        html: email.html,
      }),
    });
    if (!response.ok) {
      throw new Error(`Resend rejected the email: ${response.status}`);
    }
  }
}
