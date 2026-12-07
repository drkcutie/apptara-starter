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
  - Search open issues first (`gh issue list --search "<feature> in:title"`) and comment on a match instead of opening a duplicate.
- **Ship**: for changed, one branch and one PR titled `docs(feature-maps): sync <features>`, containing only map files. Run `pnpm check` before pushing.

## Heartbeat

Last step, whatever the outcome, including blocked. The heartbeat is the body of the one open issue labelled `agent-heartbeat`; the session-start hook and the watchdog read it.

1. Find it: `gh issue list --label agent-heartbeat --state open --json number,body --limit 1`. None → create the label if missing (`gh label create agent-heartbeat --description "Daily scheduled task heartbeat"`), then the issue: `gh issue create --title "Daily scheduled task heartbeat" --label agent-heartbeat --body ""`.
2. Read `outcome:` from its current body; that becomes `previous-outcome:`.
3. Replace the body (editing a body sends no notifications; never comment):

```bash
gh issue edit <number> --body "last-run: <UTC ISO 8601 timestamp, such as 2026-12-08T03:00:00Z>
outcome: <clean|changed|blocked>
previous-outcome: <outcome from step 2, or none>
features-driven: <Features whose commands all ran>
features-total: <count of apps/web/src/features/*/verify.ts>
pull-request: <URL or none>
issues: <URLs filed or commented on, or none>
blocked-reason: <one line, or none>"
```

Report the same lines as your final message.
