# CLAUDE.md

fenix (code name): event-triggered surveys, centered on the person, that close the loop with what was done.

## Read first
- `FOUNDATIONS.md`: what fenix is, principles, flow, glossary. Source of truth.
- `MANIFESTO.md`: contract between fenix, companies and people. Every feature must respect it.
- `CONVENTIONS.md`: how we write code. Every change must follow it.
- `HARDENING.md`: how the app is protected and why. Any security change must respect it.

## Writing rules
1. Be concise. Bullets and tables over prose.
2. All project content in English: docs, texts, tasks, code, comments.

## Working rules
- Don't contradict `FOUNDATIONS.md` or `MANIFESTO.md`. If a task conflicts with them, stop and ask.
- Be practical: don't chase edge cases endlessly. Done is better than perfect.
- No status in docs: describe what is.

## Agents
- `planner` (`.claude/agents/planner.md`): discusses what to build and creates a GitHub parent issue plus its sub-issues. Start it from the agent view (`claude agents`) with `@planner <idea>`, or `claude --agent planner`.
- `worker` (`.claude/agents/worker.md`): claims one parent issue, plans all its sub-issues for one user OK, then builds them one by one with TDD, each working before the next. Only touches issue comments and status, never descriptions. One PR per parent by default; one per sub-issue on request. Start it from the agent view with `@worker <parent issue>`, or `claude --worktree <name> --agent worker`. It works in its own worktree.
- `reviewer` (`.claude/agents/reviewer.md`): independent AI review of a draft PR, on behalf of its assignee, at the strictness in `.claude/review.json`. One inline comment per finding and a Yes/No verdict. Start it from the agent view with `@reviewer review PR #<pr>`, or `claude --worktree review-<pr> --agent reviewer`. It works in its own worktree.

## Review report
- For large PRs, ask the `worker` in its conversation for a review report. It writes the notes, builds the report (`pnpm review:build <pr>`), starts the viewer (`pnpm review <pr>`) and gives you its localhost URL.
- The viewer lists files by priority (must, should, optional), with the diff or the full file, the explanation, tests and plan decision next to the code.
- Checking every must-review file sets the `human-review` commit status on the PR's head and posts a one-line comment, with your `gh`. It's informational, not a required check: approving stays an explicit act on GitHub.
- In the diff, click a line number to comment on it. Comments go to your pending review on GitHub, with your `gh`; submit the review there. The PR's comments show under their lines.

## AI identity
Everything AI produces is attributed to the `fenix-ai-agent[bot]` GitHub App, so it's easy to tell from human work.
- GitHub writes (issues, comments, status, PRs): always through `.claude/bin/fenix-ai-agent-gh` instead of `gh`. Plain `gh` is for reads only.
- Exception: the `reviewer` posts its review and verdict with the PR assignee's account, each comment marked `🤖 Fenix AI Reviewer (on behalf of @<assignee>)`.
- The app's private key lives outside the repo, at `~/.config/fenix-ai-agent/private-key.pem`.

## Guardrails
- Agent rules are enforced by hooks in `.claude/hooks/` and permissions in `.claude/settings.json`. Tests: `.claude/hooks/tests/run.sh`.
- If a hook blocks you, don't work around it: tell the user.
- Any change to a markdown (`.md`) file asks the user first: they're the docs.
- Git and PRs follow each agent's own flow, also in background sessions: no extra commits, pushes or PRs beyond it.

## Issues
- Work is tracked in GitHub issues (`gh` CLI). The `create-issue` skill (`.claude/skills/create-issue/`) defines the details.
