#!/usr/bin/env bash
# Rules for the planner (PreToolUse, from its frontmatter).
set -uo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

if [[ "$tool" =~ ^(Edit|Write|NotebookEdit)$ ]]; then
  deny "the planner doesn't write files. Propose the change to the user instead."
fi

[[ "$tool" == "Bash" ]] || exit 0

while IFS= read -r seg; do
  seg=$(strip_prefix <<<"$seg")
  if grep -Eq '^git([[:space:]]+-[^[:space:]]+)*[[:space:]]+(add|commit|push|merge|rebase|reset|restore|stash|cherry-pick|revert|tag)([[:space:]]|$)' <<<"$seg" \
    || grep -Eq '^git[[:space:]]+(switch|checkout)[[:space:]]+(-c|-b|-C|-B)([[:space:]]|$)' <<<"$seg"; then
    deny "the planner only plans: no commits, pushes or branch changes."
  fi
done < <(segments)

exit 0
