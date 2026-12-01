#!/usr/bin/env bash
# Rules for the worker agent (PreToolUse, from its frontmatter).
set -uo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

# Files change only inside a worktree.
if [[ "$tool" =~ ^(Edit|Write|NotebookEdit)$ ]]; then
  [[ "$file" == */.claude/worktrees/*/* ]] \
    || deny "the worker agent only changes files inside its worktree (.claude/worktrees/<name>)."
  exit 0
fi

[[ "$tool" == "Bash" ]] || exit 0

# On issues: comments and status only. Titles, descriptions and new issues belong to the planner.
if has 'fenix-ai-agent-gh[[:space:]]+issue[[:space:]]+create'; then
  deny "the worker agent doesn't create issues. Tell the user; they create it with the planner."
fi
if has 'fenix-ai-agent-gh[[:space:]]+issue[[:space:]]+edit[^;&|]*[[:space:]](--title|--body|--body-file|-t|-b|-F)([[:space:]=]|$)'; then
  deny "the worker agent never edits issue titles or descriptions; only comments and status."
fi
if has 'issues/[0-9]+([[:space:]]|$)' && has '(-f|-F|--field|--raw-field)[[:space:]]+(title|body)='; then
  deny "the worker agent never edits issue titles or descriptions; only comments and status."
fi

exit 0
