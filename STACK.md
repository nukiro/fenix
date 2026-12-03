# fenix — Stack

## Overview
| Piece | Choice | Why |
|---|---|---|
| Language | TypeScript everywhere | One language across services; large ecosystem for an open-source framework. |
| Repo | Monorepo | Framework and fenix live together, separated by package. |
| Web + API | Next.js | Events API, survey web and company dashboard in one app. |
| Database | PostgreSQL | Standard, self-hostable, available on any cloud. |
| AI | Choose your provider | Pluggable: the framework doesn't depend on any AI provider. |

## Repo layout
| Path | What |
|---|---|
| `packages/core` | The framework: domain, red lines, models and interfaces, messaging and email. |
| `apps/web` | Next.js app: events API, survey web, company dashboard. |
| `services/analysis` | Analysis service: analyzes responses and generates findings. |
| `tools/review` | Review report: builds and serves an interactive report for a PR. Dev-only, never shipped. |

Packages are scoped `@fenix/` (`@fenix/core`, `@fenix/web`, `@fenix/analysis`, `@fenix/review`). Inside `packages/core/src`: `domain`, `ports`, `use-cases`, `adapters` (see `CONVENTIONS.md`).

## Database
| Piece | Choice | Why |
|---|---|---|
| ORM + migrations | Drizzle ORM; drizzle-kit generates the migrations | Typed schema in TypeScript; migrations are plain, versioned SQL. |
| Driver | `postgres` (postgres.js) | Pure JavaScript, no native build. |
| Local database | PostgreSQL 19 in `compose.yaml`, image pinned by digest, port bound to `127.0.0.1`; Docker or Podman | Same database locally and in CI. See `HARDENING.md`. |
| Schema | `packages/core/src/adapters/db/schema.ts`; migrations in `packages/core/drizzle` | Shared adapter (`CONVENTIONS.md`). |
| Seed | `pnpm db:seed`: one example company with its API key, one example event with its questions | In 0.1.0 companies and events are created only this way. |
| Config | `DATABASE_URL`, read from the root `.env` (`.env.example` has the local value) | One setting; read only in entry points. |

## Tooling
| Piece | Choice | Why |
|---|---|---|
| Runtime | Node 26 (`engines`, `.nvmrc`) | Current LTS; same version locally and in CI. |
| Package manager | pnpm workspaces, pinned via `packageManager` | Fast, strict, native monorepo support. |
| Supply chain | Exact versions, 72h minimum release age, dependency build scripts blocked except an allowlist, no exotic subdependencies, no trust downgrades, npm registry only, frozen lockfile | A compromised release rarely survives 72h; nothing runs on install unless allowed. |
| Updates | Dependabot weekly for npm, GitHub Actions, the container base image and the `compose.yaml` image, 3-day cooldown, minor/patch grouped | Matches the minimum release age. |
| Telemetry and upgrades | Next.js telemetry off (`NEXT_TELEMETRY_DISABLED=1`), agent upgrade nudge off (`experimental.agentUpgrade: false`) | No outbound calls; upgrades only through Dependabot. See `HARDENING.md`. |
| Security headers | No `X-Powered-By`; `Referrer-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Permissions-Policy` on every response | Baseline browser protections. See `HARDENING.md`. |
| Container | `apps/web/Dockerfile`: standalone Next.js output, Node 26 slim pinned by digest, non-root; Docker or Podman | Runs the app the same way anywhere. See `HARDENING.md`. |
| Types | TypeScript, shared `tsconfig.base.json`: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`, `noImplicitOverride`, `erasableSyntaxOnly`, `allowImportingTsExtensions` (relative imports end in `.ts`). Root `tsconfig.json` with project references (`composite` per workspace), checked with `tsc -b` | Catches bugs at compile time. One type graph for IDE and CI. Scripts run with Node's native TypeScript, no build step. |
| Lint + format | Biome, recommended rules | One fast tool for both. |
| Layer boundaries | Biome `noRestrictedImports`: `domain`, `ports` and `use-cases` in `packages/core` only use relative imports, never into `adapters` | Enforces ports and adapters (`CONVENTIONS.md`). |
| Tests | Vitest with v8 coverage, one shared config for all workspaces. Unit and integration tests run together; integration tests need the local database | Fast, TypeScript native. Adapters are tested against the real database. |
| Coverage | 80% lines, functions, branches, statements; the run fails below it | Same threshold locally and in CI. |
| Tools | Dev-only workspaces under `tools/`, with dev-only dependencies; never shipped | Help build fenix without adding to what runs in production. |
| Review report | `tools/review`: a bundle built from git, `gh` and the worker's notes; a viewer on `node:http` with server-rendered HTML and one small script (plain JS, types checked by `tsc`); highlight.js for syntax highlighting; Mermaid for the flow diagram | Large PRs are slow to review on GitHub. Nothing to compile. See `HARDENING.md`. |

## Commands
Run from the repo root.

| Command | What |
|---|---|
| `pnpm install --frozen-lockfile` | Install exactly what the lockfile says. |
| `podman compose up -d` | Start the local database (`docker compose` works the same). |
| `podman compose down -v` | Stop the local database and delete its data. |
| `pnpm db:migrate` | Apply the migrations. |
| `pnpm db:generate` | Generate a migration after changing the schema. |
| `pnpm db:seed` | Load the example company, API key and event; prints the API key once. |
| `pnpm test` | All tests with coverage; needs the local database up; fails below the threshold. |
| `pnpm test:watch` | Tests in watch mode, for development. |
| `pnpm lint` | Lint and format check; fails on errors. |
| `pnpm format` | Apply format and safe lint fixes. |
| `pnpm typecheck` | Type-check every workspace. |
| `pnpm review:build <pr>` | Build the PR's review report: reads `.review/<pr>/notes.json`, writes `.review/<pr>/report.json`. |
| `pnpm review <pr>` | Serve the PR's review report on `127.0.0.1` and print its URL. |
| `podman build -f apps/web/Dockerfile -t fenix-web .` | Build the web image (`docker` works the same). |
| `podman run --rm -p 3000:3000 fenix-web` | Run the web image on http://localhost:3000. |

CI (`.github/workflows/test.yml`) runs install, lint and typecheck, starts the database with `docker compose up -d --wait`, then runs test on every PR to `main`.
