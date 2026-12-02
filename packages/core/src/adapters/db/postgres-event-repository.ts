import { and, asc, eq } from "drizzle-orm";
import type { Event, Option } from "../../domain/event.ts";
import type { EventRepository } from "../../ports/event-repository.ts";
import type { Database } from "./database.ts";
import { events, options, questions } from "./schema.ts";

export class PostgresEventRepository implements EventRepository {
  readonly #db: Database;

  constructor(db: Database) {
    this.#db = db;
  }

  async findByKey(companyId: string, key: string): Promise<Event | null> {
    const [event] = await this.#db
      .select()
      .from(events)
      .where(and(eq(events.companyId, companyId), eq(events.key, key)));
    if (!event) return null;

    const rows = await this.#db
      .select({
        questionId: questions.id,
        text: questions.text,
        optionId: options.id,
        label: options.label,
      })
      .from(questions)
      .innerJoin(options, eq(options.questionId, questions.id))
      .where(eq(questions.eventId, event.id))
      .orderBy(asc(questions.position), asc(options.position));

    // Rows come one per option, already ordered: group them back into questions.
    const byId = new Map<string, { id: string; text: string; options: Option[] }>();
    for (const row of rows) {
      const question = byId.get(row.questionId) ?? {
        id: row.questionId,
        text: row.text,
        options: [],
      };
      question.options.push({ id: row.optionId, label: row.label });
      byId.set(row.questionId, question);
    }

    return { ...event, questions: [...byId.values()] };
  }
}
