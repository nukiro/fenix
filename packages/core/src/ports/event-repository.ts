import type { Event } from "../domain/event.ts";

export interface EventRepository {
  /** The company's event with that key, with its questions in order, or null. */
  findByKey(companyId: string, key: string): Promise<Event | null>;
}
