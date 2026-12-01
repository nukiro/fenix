# Shared helpers for fenix PreToolUse hooks. Sourced, not executed.
# A hook reads the tool call as JSON on stdin; exit 2 blocks it and stderr is shown to Claude.

input=$(cat)
tool=$(jq -r '.tool_name // ""' <<<"$input")
cmd=$(jq -r '.tool_input.command // ""' <<<"$input")
file=$(jq -r '.tool_input.file_path // .tool_input.notebook_path // ""' <<<"$input")

deny() {
  printf 'Blocked by fenix guardrails: %s\n' "$1" >&2
  exit 2
}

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
