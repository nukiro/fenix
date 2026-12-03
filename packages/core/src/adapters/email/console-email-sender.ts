import type { Email, EmailSender } from "../../ports/email-sender.ts";

export type ConsoleEmailSenderConfig = {
  readonly log: (message: string) => void;
};

/** For local development without a Resend key: the email is printed, nothing leaves the machine. */
export class ConsoleEmailSender implements EmailSender {
  readonly #log: (message: string) => void;

  constructor(config: ConsoleEmailSenderConfig) {
    this.#log = config.log;
  }

  async send(email: Email): Promise<void> {
    this.#log(
      [
        "Email not sent (no RESEND_API_KEY): printed here instead.",
        `To: ${email.to}`,
        `Subject: ${email.subject}`,
        "",
        email.text,
      ].join("\n"),
    );
  }
}
