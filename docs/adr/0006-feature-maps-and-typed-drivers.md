# Changes are verified through Feature maps and typed drivers

Every web Feature has a Feature map (`.claude/skills/verify/features/<feature>.md`) written from the user's point of view, and a typed driver (`apps/web/src/features/<feature>/verify.ts`) whose actions and Invariants run as `pnpm verify <feature> <command>` against the running stack as seeded test users, recording a screenshot, the accessibility tree, API reads and a Playwright trace. Agents need one reliable way to prove a change works, and reviewers need evidence rather than claims. Prose-only maps with selectors drift and cannot run; free-form test suites let each agent invent its own approach. The design follows Lauren Tan's verification-skill-example.

## Consequences

- Maps hold no selectors; anything learned while investigating becomes a driver command.
- `pnpm check` requires a map and a driver per Feature, requires the map's commands to exist in the driver, and fails when Feature components change after the map's `sync: <commit>` line.
- CI runs every command of every Feature (`pnpm e2e`), and a daily scheduled task drives them against staging and fixes drifted map prose.
- Driving needs a running stack and seeded test accounts (`pnpm seed`), which exist locally and in CI but not yet on staging (see `docs/proposals.md`).
