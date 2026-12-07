#!/usr/bin/env bash
set -euo pipefail

repository="${1:-$(gh repo view --json nameWithOwner --jq .nameWithOwner)}"
ruleset_file="$(dirname "$0")/rulesets/main.json"
ruleset_name="$(jq -r .name "$ruleset_file")"

gh api --method PATCH "repos/${repository}" \
  -F allow_squash_merge=true \
  -F allow_merge_commit=false \
  -F allow_rebase_merge=false \
  -F allow_auto_merge=false \
  -F delete_branch_on_merge=true \
  -f squash_merge_commit_title=PR_TITLE \
  -f squash_merge_commit_message=PR_BODY \
  --silent

existing_id="$(gh api "repos/${repository}/rulesets" --jq ".[] | select(.name == \"${ruleset_name}\") | .id")"
if [[ -n "${existing_id}" ]]; then
  gh api --method PUT "repos/${repository}/rulesets/${existing_id}" --input "${ruleset_file}" --silent
else
  gh api --method POST "repos/${repository}/rulesets" --input "${ruleset_file}" --silent
fi

echo "Applied squash-only merges and the ${ruleset_name} ruleset to ${repository}."
