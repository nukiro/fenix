# CLAUDE.md

fenix (code name): event-triggered surveys, centered on the person, that close the loop with what was done.

## Read first
- `FOUNDATIONS.md`: what fenix is, principles, flow, glossary. Source of truth.
- `MANIFESTO.md`: contract between fenix, companies and people. Every feature must respect it.
- `CONVENTIONS.md`: how we write code. Every change must follow it.

## Writing rules
1. Be concise. Bullets and tables over prose.
2. All project content in English: docs, texts, tasks, code, comments.

## Working rules
- Don't contradict `FOUNDATIONS.md` or `MANIFESTO.md`. If a task conflicts with them, stop and ask.
- Be practical: don't chase edge cases endlessly. Done is better than perfect.
- No status in docs: describe what is.

## Agents
- `planner` (`.claude/agents/planner.md`): discusses what to build and creates a GitHub parent issue plus its sub-issues. Start it with `claude --agent planner`.
- `work` (`.claude/agents/work.md`): claims one parent issue, plans all its sub-issues for one user OK, then builds them one by one with TDD, each working before the next. Only touches issue comments and status, never descriptions. One PR per parent by default; one per sub-issue on request. Start it in a worktree: `claude --worktree <name> --agent work`.

## AI identity
Everything AI produces is attributed to the `fenix-ai-agent[bot]` GitHub App, so it's easy to tell from human work.
- Commits: authored by the bot (set in `.claude/settings.json`); the committer is the person running the session.
- GitHub writes (issues, comments, status, PRs): always through `.claude/bin/fenix-ai-agent-gh` instead of `gh`. Plain `gh` is for reads only.
- The app's private key lives outside the repo, at `~/.config/fenix-ai-agent/private-key.pem`.

## Commits
- Conventional Commits. No `Co-Authored-By` trailer.
- PRs are merged by a person, with a merge commit, so each commit keeps its author.
- `main` is protected: changes only through a PR, with at least one approval, and the `test` check (`.github/workflows/test.yml`, PRs to `main` only) must pass.

## Issues
- Work is tracked in GitHub issues (`gh` CLI). The `create-issue` skill (`.claude/skills/create-issue/`) defines the details.
- Status (`Todo`, `In progress`, `In review`, `Done`...) is the native issue status. The `issue-status` skill (`.claude/skills/issue-status/`) reads and sets it.
