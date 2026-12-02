export type Email = {
  readonly to: string;
  readonly subject: string;
  readonly text: string;
  readonly html: string;
};

export interface EmailSender {
  send(email: Email): Promise<void>;
}
