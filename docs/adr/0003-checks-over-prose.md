# Rules are checks, not prose

Every company rule is a deterministic check that fails with a message naming the fix, and `CLAUDE.md` only lists commands and points to the glossary, ADRs and skills. Agents skip or over-apply rules written as instructions, and reviewers cannot trust a rule nothing enforces, so a rule that cannot be checked is not adopted.

## How it works

- `pnpm check` is the single entry point: one file per rule in `checks/src/rules/`, wrapping ESLint, clippy, ast-grep, squawk, Biome, rustfmt and custom TypeScript checks. Every rule is an error; the only notice is unlisted markdown.
- Each rule has a failing and a passing sample under `checks/samples/<rule>/`, and the `rule-messages` meta-check makes every message read "`<X>` is banned. Use `<Y>` instead".
- Claude Code hooks in `.claude/settings.json` guard the rules themselves: lint configs, `checks/`, the hooks, existing migrations and auth code are locked against agent edits, and after three consecutive failed check runs further runs are blocked until the user replies, so an agent stops instead of looping or weakening a check.
- CI runs the same commands as ordered stages whose job names `.github/rulesets/main.json` requires; code owners review changes to the checks.

## Consequences

- A new rule costs a check, two samples and a message, not a paragraph; a rule nobody can express as a check stays unwritten.
- Changing a rule is a human change to a locked, code-owned path, so agents report a needed change rather than making it.
- Escape hatches (`any`, `as`, `unwrap`, disable directives, inline lint config) are themselves banned, so the only way past a failing check is to fix the cause.
