---
name: markdown-cleanup
description: Daily cleanup that proposes deleting unlisted markdown in at most one PR, listing each file with the commit and author that added it. Run by the daily scheduled task.
disable-model-invocation: true
---

# Clean up unlisted markdown

Markdown outside the allowlist in `checks/src/markdown-allowlist.ts` (README, CLAUDE.md, GLOSSARY.md, DESIGN.md, ADRs, proposals, agent docs, `.claude/` files and Feature maps) is proposed for deletion. Nothing is deleted without review: the PR is the proposal.

Done means: either no unlisted markdown exists, or exactly one open PR proposes deleting all of it and its body lists every file with its origin.

## Steps

1. Start from the default branch, up to date: `git switch main && git pull --ff-only`.
2. `pnpm markdown:unlisted`. It prints a table of every unlisted markdown file with the commit and author that added it (`not committed` for untracked files). Empty output → nothing to do; report `markdown-cleanup: clean` and stop.
3. Look for an open cleanup PR: `gh api "repos/$GITHUB_REPOSITORY/pulls?state=open&per_page=100" --jq '.[] | select(.head.ref | startswith("claude/markdown-cleanup")) | .html_url'`. One exists → do not open another. Report its URL and stop; the owner has not reviewed it yet.
4. Create `claude/markdown-cleanup-<YYYY-MM-DD>`, `git rm` every file in the table, and commit with the title `chore(markdown): remove unlisted markdown`. Change nothing else: if a file's content belongs in a listed file, say so in the PR body instead of moving it.
5. `pnpm check`, then push the branch.
6. Open the PR with `gh api` (cloud sessions reject `gh pr`). `$GITHUB_REPOSITORY` is `<owner>/<repo>`; set it from `git remote get-url origin` when it is empty.

```bash
gh api -X POST "repos/$GITHUB_REPOSITORY/pulls" -f title="chore(markdown): remove unlisted markdown" \
  -f head="claude/markdown-cleanup-<YYYY-MM-DD>" -f base=main -f body="$(cat <<'EOF'
These markdown files are not on the allowlist in `checks/src/markdown-allowlist.ts`, so the daily cleanup proposes deleting them. Close this PR, or restore a file in it, to keep one; add it to the allowlist so it is not proposed again.

<the table printed by pnpm markdown:unlisted>
EOF
)" --jq .html_url
```

Report `markdown-cleanup: <PR URL, existing PR URL or clean>` as your final line.
