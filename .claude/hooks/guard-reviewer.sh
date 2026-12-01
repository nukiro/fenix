#!/usr/bin/env bash
# Rules for the reviewer (PreToolUse, from its frontmatter).
set -uo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

if [[ "$tool" =~ ^(Edit|Write|NotebookEdit)$ ]]; then
  deny "the reviewer never changes files. Report findings as PR comments."
fi

[[ "$tool" == "Bash" ]] || exit 0

# Report only: never approve, request changes or speak as the bot.
if grep -Eq 'APPROVE([^D]|$)|REQUEST_CHANGES' <<<"$cmd"; then
  deny "the reviewer only posts COMMENT reviews; approving or requesting changes is for people."
fi
if has 'fenix-ai-agent-gh'; then
  deny "the reviewer writes as the PR's assignee with plain gh, not as the bot."
fi

while IFS= read -r seg; do
  seg=$(strip_prefix <<<"$seg")
  if grep -Eq '^(\S*/)?gh[[:space:]]+pr[[:space:]]+review([[:space:]]|$)' <<<"$seg"; then
    deny "use a COMMENT review through 'gh api .../pulls/<pr>/reviews', not 'gh pr review'."
  fi
  if grep -Eq '^git([[:space:]]+-[^[:space:]]+)*[[:space:]]+(add|commit|push|merge|rebase|reset|restore|stash|cherry-pick|revert|tag)([[:space:]]|$)' <<<"$seg"; then
    deny "the reviewer never commits or pushes."
  fi
  if changes_branch "$seg" && ! in_worktree; then
    deny "check out the PR only inside a worktree (EnterWorktree, name review-<pr>), never in the main checkout."
  fi
done < <(segments)

exit 0
