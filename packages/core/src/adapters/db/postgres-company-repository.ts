import { eq } from "drizzle-orm";
import type { Company } from "../../domain/company.ts";
import type { CompanyRepository } from "../../ports/company-repository.ts";
import { hashApiKey } from "./api-key.ts";
import type { Database } from "./database.ts";
import { apiKeys, companies } from "./schema.ts";

export class PostgresCompanyRepository implements CompanyRepository {
  readonly #db: Database;

  constructor(db: Database) {
    this.#db = db;
  }

  async findByApiKey(apiKey: string): Promise<Company | null> {
    const [company] = await this.#db
      .select({ id: companies.id, createdAt: companies.createdAt, name: companies.name })
      .from(apiKeys)
      .innerJoin(companies, eq(companies.id, apiKeys.companyId))
      .where(eq(apiKeys.keyHash, hashApiKey(apiKey)));
    return company ?? null;
  }
}
