---
name: create-issue
description: Use when creating fenix GitHub issues, either a parent issue (Feature, Task or Bug) after talking with the user or the sub-issues that split a parent into ordered steps. Defines the title, body, issue type, label, size, dependencies, assignee and milestone.
argument-hint: "[parent | sub <parent-number>] [summary]"
---

# Create a fenix issue

Issues are short. They say *what* and *why*, not *how*. The agent that picks one up plans it in depth.

Parent issues and sub-issues are created as the `fenix-ai-agent[bot]` GitHub App: every write below goes through `.claude/bin/fenix-ai-agent-gh`, never plain `gh`.

## Model
| Level | What | Issue type | Label | Body |
|---|---|---|---|---|
| Parent issue | Something the user wants built, agreed with the planner | `Feature` / `Task` / `Bug` | `product` / `tooling` | Context, Goal, Folders |
| Sub-issue | One step of a parent. A parent has at least one. | none (Size field) | none | Description, Folders |

### Docs sub-issue (always first)
Every parent's **first** sub-issue is its documentation step, so docs stay ordered and easy to find at review.
- Title: `Update docs for <short parent topic>`.
- Description: which docs this parent changes (`STACK.md`, `CONVENTIONS.md`, `README`...) and what in them. If none is apparent, say so: the step still exists to check them.
- Never `FOUNDATIONS.md`, `MANIFESTO.md` or `versions/` unless the user asks.
- Usually size `XS` or `S`. Folders: repo root.

### Type (parent only)
Use GitHub's native issue type (`--type`).
| Type | When |
|---|---|
| `Feature` | New capability that touches **several** folders (e.g. `apps/web` + `packages/core`). |
| `Task` | Work that touches **one** folder only. |
| `Bug` | Something that doesn't work as expected. |

### Label (parent only)
Exactly one label per parent (`--label`). Sub-issues have none. Both labels exist; never create others.
| Label | When |
|---|---|
| `product` (default) | fenix itself: its code, infra and CI. |
| `tooling` | How the team works, not the product: agents, hooks, skills, dev tools. |

### Size (sub-issues only)
Set in GitHub's native **Size** issue field, never in the body. Size measures complexity, not time.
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

## Folders
`packages/core`
```

## Dependencies
- **Sub-issues run one after another, never in parallel.** Create them in order. Each one after the first is blocked by the previous one.
- **Parent issues** can depend on other parents. Add a "blocked by" link only when one really needs the other. Parents without dependencies can run in parallel.

## Defaults
- Assignee: the person running the session: `$(gh api user --jq .login)`. Not `@me`: with the bot token it would be the bot.
- Milestone: none, unless the user names one (e.g. `v0.1.0`). Check it exists first: `gh api repos/{owner}/{repo}/milestones --jq '.[].title'`. If it doesn't, ask.
- Status: always `Backlog`, for parent and sub-issues (set with the `issue-status` skill). The user moves a parent to `Todo` once reviewed; the `worker` agent moves its sub-issues.

## Procedure
1. Draft the title, type, label and body. **Show the draft to the user and create it only once they agree.** For sub-issues, show the whole ordered list at once.
2. Create the parent:
   ```bash
   .claude/bin/fenix-ai-agent-gh issue create --title "<title>" --type Feature --label product --assignee "$(gh api user --jq .login)" [--milestone v0.1.0] --body "$(cat <<'EOF'
   ...
   EOF
   )"
   ```
3. Create each sub-issue in order:
   ```bash
   .claude/bin/fenix-ai-agent-gh issue create --parent <parent> --title "<title>" --assignee "$(gh api user --jq .login)" [--milestone v0.1.0] --body "..."
   .claude/bin/fenix-ai-agent-gh issue edit <this> --add-blocked-by <previous-sub-issue>   # all but the first
   ```
   Then set its Size field (look IDs up by name; never hardcode them):
   ```bash
   gh api graphql -f query='{repository(owner:"nukiro",name:"fenix"){issueFields(first:20){nodes{... on IssueFieldSingleSelect{id name options{id name}}}}}}'
   .claude/bin/fenix-ai-agent-gh api graphql -f i=<issue node id> -f f=<Size field id> -f o=<option id> \
     -f query='mutation($i:ID!,$f:ID!,$o:ID!){setIssueFieldValue(input:{issueId:$i,issueFields:[{fieldId:$f,singleSelectOptionId:$o}]}){issue{number}}}'
   ```
4. Link parent dependencies if there are any: `.claude/bin/fenix-ai-agent-gh issue edit <parent> --add-blocked-by <other-parent>`.
5. Set every issue created to `Backlog`.
6. Report the issue numbers and URLs to the user.
