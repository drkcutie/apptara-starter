---
name: maintain-feature-map
description: Daily upkeep of the Feature maps. Drives every Feature, fixes drifted map prose in at most one PR, files other findings as issues and writes the heartbeat.
disable-model-invocation: true
argument-hint: "[web URL to drive, default from .env.local]"
---

# Maintain the Feature maps

Read `.claude/skills/maintain-verification-skill/SKILL.md` and follow its pass, with the overrides below. Where the two disagree, this file wins. The verify skill it maintains is `.claude/skills/verify/`.

Done means: every Feature with a map was driven with every command, the outcome is one of clean, changed or blocked, at most one PR is open for this run, every other finding is an issue, and the heartbeat issue shows this run.

## Overrides

- **Edit scope**: only the Feature map files `.claude/skills/verify/features/<feature>.md`. Never edit `verify.ts`, `SKILL.md` files, product code or checks.
- **Index hygiene**: there is no `features/README.md`. The index is the set of `apps/web/src/features/*/verify.ts` drivers; each must have exactly one map, and `pnpm check` proves it.
- **Live pass**: the driver commands are the only way to drive. Run every command every map names, with `pnpm verify <feature> <command>`, after `pnpm verify doctor` passes. When the prompt names a web URL (such as staging), set `WEB_URL` and `VERIFY_API_URL` to it for the run.
- **Triage**:
  - Doc drift (the map describes something the app no longer does, or misses what it does) → fix the map prose, and move its `sync:` line to the commit you drove.
  - Harness gap (a user-visible behaviour no driver command covers, or a command that cannot drive working behaviour) → open an issue labelled `ready-for-agent` naming the Feature, the behaviour and the evidence folder.
  - Product gap (the app is broken) → open an issue labelled `needs-triage` with the failing command, its `failure.txt` and the evidence folder.
  - Search open issues first and comment on a match instead of opening a duplicate.
- **Ship**: for changed, one branch and one PR titled `docs(feature-maps): sync <features>`, containing only map files. Run `pnpm check` before pushing.
- **GitHub**: use `gh api` REST calls only. Cloud sessions, where the scheduled task runs, reject `gh issue` and `gh pr` because they use GraphQL. `$GITHUB_REPOSITORY` is `<owner>/<repo>`; set it from `git remote get-url origin` when it is empty.

```bash
gh api "search/issues?q=repo:$GITHUB_REPOSITORY+is:issue+is:open+<feature>+in:title" --jq '.items[] | "\(.number) \(.title)"'
gh api -X POST "repos/$GITHUB_REPOSITORY/issues/<number>/comments" -f body="<finding>" --jq .html_url
gh api -X POST "repos/$GITHUB_REPOSITORY/issues" -f title="<title>" -f body="<finding>" -f "labels[]=<label>" --jq .html_url
gh api -X POST "repos/$GITHUB_REPOSITORY/pulls" -f title="<title>" -f head="<branch>" -f base=main -f body="<summary>" --jq .html_url
```

## Heartbeat

Last step, whatever the outcome, including blocked. The heartbeat is the body of the one open issue labelled `agent-heartbeat`; the session-start hook and the watchdog read it. `pnpm heartbeat` finds or creates that issue, carries its `outcome:` over as `previous-outcome:`, counts `features-total` from the `verify.ts` drivers and replaces the body. It never comments, so the update sends no notifications.

```bash
pnpm heartbeat --outcome <clean|changed|blocked> --features-driven <Features whose commands all ran> \
  [--pull-request <URL>]... [--issue <URL filed or commented on>]... [--blocked-reason "<one line>"]
```

`--blocked-reason` is required when the outcome is blocked. The command prints the body it wrote:

```text
last-run: 2026-12-08T03:00:00Z
outcome: changed
previous-outcome: clean
features-driven: 2
features-total: 2
pull-request: https://github.com/<owner>/<repo>/pull/12
issues: none
blocked-reason: none
```

Report the same lines as your final message.
