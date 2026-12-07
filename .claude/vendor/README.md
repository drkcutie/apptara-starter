# Vendored skills

Third-party skills stay byte-for-byte as published, except for the recorded patch below. Every vendored path is listed in `checks/vendored.json`, so `pnpm check` and `pnpm lint` skip them. To change one, update it from upstream; never edit it in place.

| Path | Source | Pin | Licence |
| --- | --- | --- | --- |
| `.claude/skills/create-verification-skill/`, `maintain-verification-skill/`, `create-formal-verification-skill/`, `maintain-formal-verification-skill/`, `.claude/docs/harness/claude-code.md` | pstack by Lauren Tan, Claude Code variant: `harness/pstack/claude-code/` in https://github.com/cursor/plugins | v0.15.51, commit `aa9d1dfec8a1e0a24e6cd71fb4f85d8ce66e75cb` | MIT, `pstack/LICENSE` (copied into each folder) |
| `.claude/skills/impeccable/`, `.claude/agents/impeccable-*.md` | impeccable by Paul Bakaus, https://github.com/pbakaus/impeccable | npm `impeccable@4.13.2` (engine 0.1.36) | Apache-2.0, `.claude/skills/impeccable/LICENSE` |
| `.claude/skills/tech-decisions/` | The owner's personal skill, copied from `~/.claude/skills/tech-decisions/` | copied 2026-12-07 | internal |

## pstack

The four skills and the Claude Code adapter they link to (`../../docs/harness/claude-code.md`) keep upstream's layout under `.claude/`, so `.claude/` plays the role of upstream's `harness/pstack/claude-code/`.

One recorded patch, `pstack/claude-skills-path.patch`, changes the output path `.cursor/skills/verify-<app>/` (and `.cursor/skills/verify-*/`) to our verify skill, `.claude/skills/verify/`, and `name: verify-<app>` to `name: verify`. Nothing else differs from upstream.

- Update or re-vendor: `.claude/vendor/pstack/update.sh [commit]` fetches a fresh copy, applies the patch and copies it in. Then bump the pin in this file and in the script.
- Prove the vendored copy matches upstream plus the patch: `CHECK_ONLY=true .claude/vendor/pstack/update.sh`. `checks/test/vendored-skills.test.ts` proves offline that the patch reapplies cleanly.

Known differences from our setup, handled by our own skills rather than the patch:

- `create-formal-verification-skill` links to pstack's `/statechart` skill (`../statechart/SKILL.md`). Statecharts are postponed in this template, so that skill is not vendored and the link dangles. Read TLA+ results by hand.
- `create-verification-skill` writes a `features/README.md` index and names the third section `Driving it with <harness>`. Our checks allow only one map per Feature and the section `Driving it`; `pnpm check` names the fix. `/add-feature-map` and `/maintain-feature-map` follow our contract.

## impeccable

Installed with its own installer:

```bash
npx impeccable@4.13.2 install --providers=claude --scope=project --no-hooks -y
```

then `LICENSE` copied in from the npm package (the installer leaves it out). Update by running the same command with a newer version and `--force`, then copying `LICENSE` again.

- **Hook**: the installer can add a design-detector hook (`SessionStart`, `PostToolUse` on Edit/Write, `Stop`) to the gitignored `.claude/settings.local.json`. It is left out of the template because it runs outside model approval and downloads a binary engine to `~/.impeccable/bin/` on first use. A developer who wants it runs `.claude/skills/impeccable/scripts/impeccable hooks on`.
- **Telemetry**: on by default upstream. `.claude/settings.json` sets `IMPECCABLE_NO_TELEMETRY=1` for every Claude Code session, which also turns off its update checks.
