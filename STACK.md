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
