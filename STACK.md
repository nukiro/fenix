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

Packages are scoped `@fenix/` (`@fenix/core`, `@fenix/web`, `@fenix/analysis`). Inside `packages/core/src`: `domain`, `ports`, `use-cases`, `adapters` (see `CONVENTIONS.md`).

## Tooling
| Piece | Choice | Why |
|---|---|---|
| Runtime | Node 26 (`engines`, `.nvmrc`) | Current LTS; same version locally and in CI. |
| Package manager | pnpm workspaces, pinned via `packageManager` | Fast, strict, native monorepo support. |
| Supply chain | Exact versions, 72h minimum release age, dependency build scripts blocked except an allowlist, no exotic subdependencies, no trust downgrades, npm registry only, frozen lockfile | A compromised release rarely survives 72h; nothing runs on install unless allowed. |
| Updates | Dependabot weekly, 3-day cooldown, minor/patch grouped | Matches the minimum release age. |
| Types | TypeScript, shared `tsconfig.base.json`: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`, `noImplicitOverride`. Root `tsconfig.json` with project references (`composite` per workspace), checked with `tsc -b` | Catches bugs at compile time. One type graph for IDE and CI. |
| Lint + format | Biome, recommended rules | One fast tool for both. |
| Layer boundaries | Biome `noRestrictedImports`: `domain`, `ports` and `use-cases` in `packages/core` only use relative imports, never into `adapters` | Enforces ports and adapters (`CONVENTIONS.md`). |
| Tests | Vitest with v8 coverage, one shared config for all workspaces | Fast, TypeScript native. |
| Coverage | 80% lines, functions, branches, statements; the run fails below it | Same threshold locally and in CI. |

## Commands
Run from the repo root.

| Command | What |
|---|---|
| `pnpm install --frozen-lockfile` | Install exactly what the lockfile says. |
| `pnpm test` | All tests with coverage; fails below the threshold. |
| `pnpm test:watch` | Tests in watch mode, for development. |
| `pnpm lint` | Lint and format check; fails on errors. |
| `pnpm format` | Apply format and safe lint fixes. |
| `pnpm typecheck` | Type-check every workspace. |

CI (`.github/workflows/test.yml`) runs install, lint, typecheck and test on every PR to `main`.
