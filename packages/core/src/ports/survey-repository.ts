import type { Survey } from "../domain/survey.ts";

export interface SurveyRepository {
  save(survey: Survey): Promise<void>;
  markSent(surveyId: string, sentAt: Date): Promise<void>;
}
