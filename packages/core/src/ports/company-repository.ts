import type { Company } from "../domain/company.ts";

export interface CompanyRepository {
  /** The company that owns the API key, or null if no company does. */
  findByApiKey(apiKey: string): Promise<Company | null>;
}
