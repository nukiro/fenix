import type { Entity } from "./entity.ts";

/**
 * One person's survey about one event they lived.
 * Sent, opened and answered times measure response rate and completion time.
 */
export type Survey = Entity & {
  readonly eventId: string;
  readonly email: string;
  readonly occurredAt: Date;
  readonly sentAt: Date | null;
  readonly openedAt: Date | null;
  readonly answeredAt: Date | null;
};
