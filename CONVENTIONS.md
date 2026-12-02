# fenix — Code conventions

How we write code. Tools and versions live in `STACK.md` and the repo config.

## Principles
1. **Readable first.** Code is read far more than written. Clear names over comments.
2. **Decoupled.** Systems talk through interfaces, never through each other's internals.
3. **Injected dependencies.** A unit receives what it needs; it never creates it.
4. **Small units.** One responsibility per module and per function.
5. **Simple.** Interfaces at boundaries between systems. Inside a module, plain functions and classes. No abstraction "just in case".

## Architecture: ports and adapters
| Layer | What | May import |
|---|---|---|
| Domain | Entities, value objects, red lines, pure rules | Nothing outside the domain |
| Ports | Interfaces to the outside: repositories, `EmailSender`, `AiProvider`, `Clock`... | Domain |
| Use cases | Application logic. One use case per file. | Domain, ports |
| Adapters | Implementations of ports: database, email, AI, HTTP handlers | Ports, domain, frameworks and SDKs |
| Composition root | Wires adapters into use cases. One per app entry point. | Everything |

- Imports point inward. Domain and use cases never import adapters, frameworks (Next.js, Drizzle) or SDKs.
- Domain, ports and use cases live in `packages/core`. Adapters live where they're used; shared ones in `packages/core` (database: `packages/core/src/adapters/db`).

## Dependency injection
- Constructor or factory parameters, typed with the port interface.
- Wired by hand in the composition root. No DI container.
- No module-level singletons or hidden globals. Time, IDs, randomness and config are injected too.
- Environment variables are read and validated once, in the composition root.

## TypeScript
- `strict` everywhere. No `any` (use `unknown` and narrow). No non-null assertions (`!`).
- `interface` for contracts (ports); `type` for data and unions.
- `readonly` by default for domain data.
- Relative imports end in `.ts`, so scripts run with Node's native TypeScript.
- Named exports only. Default exports only where a framework requires them (e.g. Next.js pages).
- Validate external input at the edge (HTTP, env, database rows from outside). Inside, trust the types.
- Errors: expected outcomes (not found, invalid input) are explicit in the return type. Throw only for the unexpected.
- `async`/`await`; no floating promises.

## Naming and files
| Thing | Style | Example |
|---|---|---|
| Files | kebab-case, named after the main export | `send-survey.ts` |
| Types, interfaces, classes | PascalCase, no `I` prefix | `EmailSender` |
| Implementations | Technology + port name | `SmtpEmailSender` |
| Functions, variables | camelCase, verbs for functions | `sendSurvey` |

- Use the glossary terms from `FOUNDATIONS.md`: event, survey, response, finding, action, closure.

## Tests
- TDD: test first, then the code that makes it pass.
- Unit tests cover domain and use cases, with in-memory fakes of the ports. Prefer a fake over a mock.
- Adapters get integration tests against real dependencies (local PostgreSQL). Each test file creates a throwaway database, migrates it and drops it at the end.
- Tests sit next to the code: `send-survey.test.ts`.
- Coverage threshold: 80% (lines, functions, branches, statements).

## Comments
- Explain *why*, not *what*.
- No commented-out code.
