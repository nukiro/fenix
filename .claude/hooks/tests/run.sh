#!/usr/bin/env bash
# Runs every case in cases.tsv against the hook scripts.
# Usage: .claude/hooks/tests/run.sh
set -uo pipefail

dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
hooks="$(dirname "$dir")"
pass=0 fail=0

while IFS=$'\t' read -r expect script tool agent input cwd; do
  [[ -z "$expect" || "$expect" == \#* ]] && continue
  if [[ "$tool" == "Bash" ]]; then
    tool_input=$(jq -n --arg c "$input" '{command: $c}')
  else
    tool_input=$(jq -n --arg p "$input" '{file_path: $p}')
  fi
  payload=$(jq -n --arg t "$tool" --arg a "$agent" --arg w "${cwd:-/tmp}" --argjson i "$tool_input" \
    '{hook_event_name: "PreToolUse", tool_name: $t, tool_input: $i, cwd: $w} + (if $a == "-" then {} else {agent_type: $a} end)')

  errfile=$(mktemp)
  out=$(printf '%s' "$payload" | "$hooks/$script.sh" 2>"$errfile")
  code=$?
  err=$(cat "$errfile"); rm -f "$errfile"
  case $code in
    0) got=$(jq -r '.hookSpecificOutput.permissionDecision // "allow"' <<<"${out:-{\}}" 2>/dev/null || echo allow) ;;
    2) got=deny ;;
    *) got="error($code)" ;;
  esac

  if [[ "$got" == "$expect" ]]; then
    pass=$((pass + 1))
  else
    fail=$((fail + 1))
    printf 'FAIL [%s] expected %s, got %s: %s\n' "$script" "$expect" "$got" "$input"
    [[ -n "$err" ]] && printf '     %s\n' "$err"
  fi
done < "$dir/cases.tsv"

printf '%d passed, %d failed\n' "$pass" "$fail"
(( fail == 0 ))
