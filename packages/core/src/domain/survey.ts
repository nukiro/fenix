import type { Entity } from "./entity.ts";

/**
 * One person's survey about one event they lived.
 * Sent, opened and answered times measure response rate and completion time.
 */
export type Survey = Entity & {
  readonly eventId: string;
  readonly email: string;
  readonly occurredAt: Date;
  /** Hash of the token in the survey link; the token itself is never stored (HARDENING.md). */
  readonly tokenHash: string;
  readonly expiresAt: Date;
  readonly sentAt: Date | null;
  readonly openedAt: Date | null;
  readonly answeredAt: Date | null;
};

// Ask only about something the person just lived (FOUNDATIONS.md, principle 5).
const LINK_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;
// A company's clock may run a little ahead of fenix's.
const CLOCK_SKEW_MS = 5 * 60 * 1000;

export const Survey = {
  expiresAt: (occurredAt: Date): Date => new Date(occurredAt.getTime() + LINK_LIFETIME_MS),
  /** An event dated in the future hasn't been lived yet, and would stretch the link's lifetime. */
  isInFuture: (occurredAt: Date, now: Date): boolean =>
    occurredAt.getTime() > now.getTime() + CLOCK_SKEW_MS,
};
