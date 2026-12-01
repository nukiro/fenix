#!/usr/bin/env bash
# Rules for every Claude session in the repo (PreToolUse, Bash).
set -uo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

[[ "$tool" == "Bash" ]] || exit 0

# A person merges PRs. Never an agent, with or without the bot.
if has '(^|[^[:alnum:]_-])(gh|fenix-ai-agent-gh)[[:space:]]+pr[[:space:]]+merge' \
  || has '/pulls/[^[:space:]]+/merge([^[:alnum:]]|$)' \
  || has 'mergePullRequest|enablePullRequestAutoMerge'; then
  deny "a person merges PRs, never an agent."
fi

# The app's private key and token stay private. The wrapper reads them itself.
if has '\.config/fenix-ai-agent|\.cache/fenix-ai-agent|private-key\.pem'; then
  deny "the fenix-ai-agent key and token are off limits. Use .claude/bin/fenix-ai-agent-gh."
fi

# Authorship comes from .claude/settings.json.
if has 'git[^;&|]*commit' && has 'co-authored-by'; then
  deny "no Co-Authored-By trailer: the bot is already the author."
fi
if has 'GIT_(AUTHOR|COMMITTER)_(NAME|EMAIL)=' \
  || has 'git[[:space:]]+([^[:space:]]+[[:space:]]+)*config[[:space:]]+(--[a-z-]+[[:space:]]+)*user\.(name|email)' \
  || has '(^|[[:space:]])-c[[:space:]]+user\.(name|email)=' \
  || has 'git[[:space:]][^;&|]*commit[^;&|]*--author'; then
  deny "don't change commit authorship; it's set in .claude/settings.json."
fi

md_write=""
while IFS= read -r seg; do
  seg=$(strip_prefix <<<"$seg")
  prog=${seg%%[[:space:]]*}

  # Markdown files are the docs: any change to them asks the user first.
  if grep -Eq ">>?[[:space:]]*$MD_PATH" <<<"$seg" \
    || { [[ "$prog" =~ ^(tee|mv|cp|rm|truncate|touch|python|python3|perl)$ ]] && grep -Eq "$MD_PATH" <<<"$seg"; } \
    || { [[ "$prog" == "sed" ]] && grep -Eq '[[:space:]](-i|--in-place)' <<<"$seg" && grep -Eq "$MD_PATH" <<<"$seg"; } \
    || { [[ "$prog" == "git" ]] && grep -Eq '[[:space:]](rm|mv|restore|checkout)[[:space:]]' <<<"$seg" && grep -Eq "$MD_PATH" <<<"$seg"; }; then
    md_write=1
  fi

  # No force-push, no push to main.
  if [[ "$prog" == "git" ]] && grep -Eq '(^|[[:space:]])push([[:space:]]|$)' <<<"$seg"; then
    if grep -Eq '[[:space:]](--force|--force-with-lease|--force-if-includes|-f)([[:space:]=]|$)|[[:space:]]\+[^[:space:]]' <<<"$seg"; then
      deny "no force-push."
    fi
    if grep -Eq '[[:space:]:](refs/heads/)?main([[:space:]]|$)' <<<"$seg"; then
      deny "no push to main: changes reach main only through a PR."
    fi
  fi

  # GitHub writes go through the bot (.claude/bin/fenix-ai-agent-gh), never plain gh.
  # Only exception: the reviewer posts its PR review and verdict as the PR's assignee.
  if [[ "$prog" =~ (^|/)gh$ ]]; then
    rest=${seg#*gh}
    if [[ "$agent" == "reviewer" ]] \
      && grep -Eq '^[[:space:]]+(pr[[:space:]]+comment[[:space:]]|api[[:space:]]+[^[:space:]]*pulls/[^/[:space:]]+/reviews([[:space:]]|$))' <<<"$rest"; then
      continue
    fi
    if grep -Eq '^[[:space:]]+(issue|pr)[[:space:]]+(create|edit|comment|close|reopen|delete|transfer|lock|unlock|pin|unpin|develop|review|ready|merge)([[:space:]]|$)' <<<"$rest" \
      || grep -Eq '^[[:space:]]+(label|release|repo|secret|variable|ruleset|workflow)[[:space:]]+(create|edit|delete|clone|upload|rename|archive|set|enable|disable|run)([[:space:]]|$)' <<<"$rest"; then
      deny "GitHub writes go through the bot: use .claude/bin/fenix-ai-agent-gh instead of gh. For repo admin settings, ask the user to run the command with '!'."
    fi
    if grep -Eq '^[[:space:]]+api([[:space:]]|$)' <<<"$rest"; then
      if grep -Eq '^[[:space:]]+api[[:space:]]+graphql' <<<"$rest"; then
        # The keyword, not field names like mutationType.
        grep -Eiq 'mutation([^[:alnum:]_]|$)' <<<"$rest" && deny "GraphQL mutations go through the bot: use .claude/bin/fenix-ai-agent-gh."
      elif grep -Eiq '(-X|--method)[[:space:]=]*(POST|PUT|PATCH|DELETE)' <<<"$rest"; then
        deny "GitHub API writes go through the bot: use .claude/bin/fenix-ai-agent-gh. For repo admin settings, ask the user to run the command with '!'."
      elif grep -Eq '[[:space:]](-f|-F|--field|--raw-field|--input)([[:space:]=]|$)' <<<"$rest" \
        && ! grep -Eiq '(-X|--method)[[:space:]=]*GET' <<<"$rest"; then
        deny "gh api with fields is a POST: use .claude/bin/fenix-ai-agent-gh, or -X GET to read."
      fi
    fi
  fi
done < <(segments)

[[ -n "$md_write" ]] && ask "this command changes a markdown (.md) file. Docs change only with the user's OK."

exit 0
