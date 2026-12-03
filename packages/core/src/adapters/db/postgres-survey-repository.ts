import { eq } from "drizzle-orm";
import type { Survey } from "../../domain/survey.ts";
import type { SurveyRepository } from "../../ports/survey-repository.ts";
import type { Database } from "./database.ts";
import { surveys } from "./schema.ts";

export class PostgresSurveyRepository implements SurveyRepository {
  readonly #db: Database;

  constructor(db: Database) {
    this.#db = db;
  }

  async save(survey: Survey): Promise<void> {
    await this.#db.insert(surveys).values(survey);
  }

  async markSent(surveyId: string, sentAt: Date): Promise<void> {
    await this.#db.update(surveys).set({ sentAt }).where(eq(surveys.id, surveyId));
  }
}
