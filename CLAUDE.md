# Working here

The checks are the rules. Run them and fix what they report; each failure message names the fix.

- `pnpm check`: every lint rule and custom check. Run it before each commit.
- `pnpm turbo run build test typecheck`: build, tests and types across the workspace.
- `pnpm verify`: drives Features against the running stack and records evidence. Run it after behaviour changes; the `verify` skill (`.claude/skills/verify/SKILL.md`) covers launching, driving and evidence.
- Skills listed in `checks/vendored.json` are third-party: update them from upstream as `.claude/vendor/README.md` describes, never in place.
- Domain words (Feature, Feature map, Invariant, Shared helper) are defined in `GLOSSARY.md`; decisions live in `docs/adr/`.

## Guardrails

Hooks in `.claude/settings.json` lock some paths and cap repeated failing check runs; ADR 0003 (`docs/adr/0003-checks-over-prose.md`) explains why. When a hook blocks you, stop, explain the change you need, and ask the user.

- **Markdown**: answer in the conversation or the PR. Write a new markdown file only when the user asks for one.

## Setup

- Install the skills plugin once per clone: `claude plugin install mattpocock-skills@claude-plugins-official --scope project`.
- MCP servers (Chrome DevTools, Playwright, Postgres as the read-only role) come from `.mcp.json`. Postgres needs the stack up (`pnpm seed` run) and `AGENT_DB_READONLY_PASSWORD` exported.

## Agent skills

### Issue tracker

Issues and specs live in GitHub Issues for drkcutie/apptara-starter, via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one root `GLOSSARY.md` plus `docs/adr/`. See `docs/agents/domain.md`.
