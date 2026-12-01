---
name: issue-status
description: Use when reading or changing the status of a fenix GitHub issue (Backlog, Todo, In progress, In review, Done...). Issue status is a native GitHub field, set through GraphQL.
argument-hint: "<issue-number> <status name>"
---

# Issue status

Issues have a native status field (not labels, not Projects). Look up IDs by name; never hardcode them. Run from inside the repo so `{owner}` and `{repo}` resolve.

## Statuses
| Status | Meaning in fenix |
|---|---|
| Backlog | Where every new issue starts. Not reviewed yet: nobody works on it. |
| Todo | Ready to start. Parent: **only the user moves it here**, once reviewed. Sub-issue: the `worker` agent moves it here once its plan is approved. |
| In progress | An agent or person is working on it. Nobody else takes it. |
| In review | Parent: all sub-issues done and PR open, until it's merged. Draft PR: AI review. Ready PR: human review. |
| Done | Sub-issue: built, tests pass, summary posted. |
| Not planned / Duplicate | Won't be done. |

## Read
```bash
gh api graphql -F owner='{owner}' -F name='{repo}' -F n=<number> \
  -f query='query($owner:String!,$name:String!,$n:Int!){repository(owner:$owner,name:$name){issue(number:$n){status{name}}}}' \
  --jq '.data.repository.issue.status.name'
```

## Set
```bash
issue_id=$(gh issue view <number> --json id --jq .id)
status_id=$(gh api graphql -F owner='{owner}' -F name='{repo}' \
  -f query='query($owner:String!,$name:String!){repository(owner:$owner,name:$name){planningStatuses(first:20){nodes{id name}}}}' \
  --jq '.data.repository.planningStatuses.nodes[] | select(.name=="<Status name>") | .id')
.claude/bin/fenix-ai-agent-gh api graphql -f i="$issue_id" -f s="$status_id" \
  -f query='mutation($i:ID!,$s:ID!){setIssueStatus(input:{issueId:$i,statusId:$s}){issue{number status{name}}}}'
```
Check the response shows the new status. The change goes through `.claude/bin/fenix-ai-agent-gh`, so it's attributed to `fenix-ai-agent[bot]`.
