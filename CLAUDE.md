# CLAUDE.md

fenix (code name): event-triggered surveys, centered on the person, that close the loop with what was done.

## Read first
- `FOUNDATIONS.md`: what fenix is, principles, flow, glossary. Source of truth.
- `MANIFESTO.md`: contract between fenix, companies and people. Every feature must respect it.

## Writing rules
1. Be concise. Bullets and tables over prose.
2. All project content in English: docs, texts, tasks, code, comments.

## Working rules
- Don't contradict `FOUNDATIONS.md` or `MANIFESTO.md`. If a task conflicts with them, stop and ask.
- Be practical: don't chase edge cases endlessly. Done is better than perfect.
- No status in docs: describe what is.

## Agents
- `planner` (`.claude/agents/planner.md`): discusses what to build and creates a GitHub parent issue plus its sub-issues. Start it with `claude --agent planner`.

## Issues
- Work is tracked in GitHub issues (`gh` CLI). The `create-issue` skill (`.claude/skills/create-issue/`) defines the details.
