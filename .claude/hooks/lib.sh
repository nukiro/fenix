# Shared helpers for fenix PreToolUse hooks. Sourced, not executed.
# A hook reads the tool call as JSON on stdin; exit 2 blocks it and stderr is shown to Claude.

input=$(cat)
tool=$(jq -r '.tool_name // ""' <<<"$input")
cmd=$(jq -r '.tool_input.command // ""' <<<"$input")
file=$(jq -r '.tool_input.file_path // .tool_input.notebook_path // ""' <<<"$input")
agent=$(jq -r '.agent_type // ""' <<<"$input")
cwd=$(jq -r '.cwd // ""' <<<"$input")

# True if the session is working inside a Claude Code worktree.
in_worktree() { [[ "$cwd" == */.claude/worktrees/* ]]; }

# True if a command segment changes the checked-out branch.
changes_branch() {
  grep -Eq '^git([[:space:]]+-[^[:space:]]+)*[[:space:]]+(switch|checkout)([[:space:]]|$)' <<<"$1" \
    || grep -Eq '^(\S*/)?gh[[:space:]]+pr[[:space:]]+checkout([[:space:]]|$)' <<<"$1"
}

deny() {
  printf 'Blocked by fenix guardrails: %s\n' "$1" >&2
  exit 2
}

# Let the call through only after the user confirms it.
ask() {
  jq -n --arg r "fenix guardrails: $1" \
    '{hookSpecificOutput: {hookEventName: "PreToolUse", permissionDecision: "ask", permissionDecisionReason: $r}}'
  exit 0
}

# A markdown path as a word: no spaces, quotes or shell operators, ending in .md.
MD_PATH='[^[:space:]"'"'"'&|;<>]+\.md([[:space:]"'"'"']|$)'

# One simple command per line: split on ; && || | and newlines.
segments() {
  sed -E 's/(\&\&|\|\||;|\|)/\n/g' <<<"$cmd"
}

# Drop leading env assignments and wrappers so the real program comes first.
strip_prefix() {
  sed -E 's/^[[:space:](]+//; :a; s/^[A-Za-z_][A-Za-z0-9_]*=("[^"]*"|'"'"'[^'"'"']*'"'"'|[^[:space:]]*)[[:space:]]+//; ta; s/^(command|exec|env|nohup|time)[[:space:]]+//; s/^timeout[[:space:]]+[^[:space:]]+[[:space:]]+//'
}

# True if the command text matches an extended regex (case-insensitive).
has() { grep -Eiq -- "$1" <<<"$cmd"; }
