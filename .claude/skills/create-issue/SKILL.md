---
name: create-issue
description: Use when creating fenix GitHub issues, either a parent issue (Feature, Task or Bug) after talking with the user or the sub-issues that split a parent into ordered steps. Defines the title, body, issue type, size, dependencies, assignee and milestone.
argument-hint: "[parent | sub <parent-number>] [summary]"
---

# Create a fenix issue

Issues are short. They say *what* and *why*, not *how*. The agent that picks one up plans it in depth.

## Model
| Level | What | Issue type | Body |
|---|---|---|---|
| Parent issue | Something the user wants built, agreed with the planner | `Feature` / `Task` / `Bug` | Context, Goal, Folders |
| Sub-issue | One step of a parent. A parent has at least one. | none | Description, Size, Folders |

### Type (parent only)
Use GitHub's native issue type (`--type`). No labels.
| Type | When |
|---|---|
| `Feature` | New capability that touches **several** folders (e.g. `apps/web` + `packages/core`). |
| `Task` | Work that touches **one** folder only. |
| `Bug` | Something that doesn't work as expected. |

### Size (sub-issues only)
Written in the body (`## Size`). Size measures complexity, not time.
| Size | Complexity |
|---|---|
| XS | Trivial, obvious change. |
| S | Simple, clear path, no design needed. |
| M | Some design choices, contained in one area. |
| L | Several moving parts or real design work. |
| XL | High complexity or many unknowns. Consider splitting it. |

## Content
- **Title**: short and descriptive, imperative, no type prefix (the issue type carries it). E.g. `Send survey email when an event arrives`.
- **Folders**: top-level monorepo folders involved (see `STACK.md` → Repo layout), e.g. `apps/web`, `packages/core`. Use the planned path if the folder doesn't exist yet.
- In English. A few lines per section. No implementation detail, no status.

Parent body:
```markdown
## Context
1–3 lines: what exists today and why this is needed.

## Goal
1–3 lines: what is true when it's done.

## Folders
`apps/web`, `packages/core`
```

Sub-issue body:
```markdown
## Description
2–4 lines: what this step delivers. Enough for an agent to plan it.

## Size
M

## Folders
`packages/core`
```

## Dependencies
- **Sub-issues run one after another, never in parallel.** Create them in order. Each one after the first is blocked by the previous one.
- **Parent issues** can depend on other parents. Add a "blocked by" link only when one really needs the other. Parents without dependencies can run in parallel.

## Defaults
- Assignee: `@me` (the authenticated `gh` user).
- Milestone: none, unless the user names one (e.g. `v0.1.0`). Check it exists first: `gh api repos/{owner}/{repo}/milestones --jq '.[].title'`. If it doesn't, ask.

## Procedure
1. Draft the title, type and body. **Show the draft to the user and create it only once they agree.** For sub-issues, show the whole ordered list at once.
2. Create the parent:
   ```bash
   gh issue create --title "<title>" --type Feature --assignee @me [--milestone v0.1.0] --body "$(cat <<'EOF'
   ...
   EOF
   )"
   ```
3. Create each sub-issue in order:
   ```bash
   gh issue create --parent <parent> --title "<title>" --assignee @me [--milestone v0.1.0] --body "..."
   gh issue edit <this> --add-blocked-by <previous-sub-issue>   # all but the first
   ```
4. Link parent dependencies if there are any: `gh issue edit <parent> --add-blocked-by <other-parent>`.
5. Report the issue numbers and URLs to the user.
