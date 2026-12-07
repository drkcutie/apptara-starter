# Standardization

The goal is **one well-understood way to do each job**: one HTTP client, one validation library, one date library, one error-handling pattern, one test runner, and one formatting style. Consistency lets a reader predict code they haven't seen, makes cross-cutting changes mechanical, and shrinks both the dependency tree and its attack surface.

## Contents

- Picking the standard
- Migrating without breaking things
- Enforcing it with tooling
- Documenting decisions and exceptions
- What to standardize first

---

## Picking the standard

1. **Inventory what exists.** List the overlapping tools and patterns, and count how often each is used (for example, `grep -rl "from 'axios'" src | wc -l`). Check manifests for direct dependencies that do the same job.
2. **Default to the majority** if it's adequate. Migrating 5 call sites to match 95 is cheap; the reverse rarely pays off.
3. **Override the majority only for a concrete reason:** the majority choice is deprecated or unmaintained, insecure, incompatible with where the stack is heading (ESM, edge runtimes, a framework upgrade), or a platform API now covers it.
4. **Prefer the ecosystem's standard** over a marginally nicer outsider: the framework's official plugin, or the library its docs assume. It integrates better and attracts more help.
5. **Check behavioral differences before declaring tools interchangeable.** Examples: axios rejects on non-2xx responses but `fetch` doesn't; date libraries differ in mutability and timezone handling; validation libraries differ in coercion and unknown-key handling. A migration plan must account for these differences.

## Migrating without breaking things

- **Stop the spread first.** Record the standard and add a lint rule that blocks new imports of the deprecated tool (see below) before migrating old code.
- **Migrate incrementally, by feature or module,** in small reviewable changes. Each change should leave the code working and tested. Avoid one giant "standardize everything" pull request.
- **Migrate opportunistically** when touching a file for other reasons, plus dedicated batches for high-traffic areas.
- **Protect behavior with tests** around each area before changing it, especially around error handling, date boundaries (timezones, DST, end-of-day), money rounding, and validation edge cases.
- **Preserve external contracts.** API response formats, error envelopes, persisted data formats and sync protocols must stay compatible unless a coordinated breaking change is planned.
- **Remove the old dependency** once the last usage is gone, and keep the lint rule so it doesn't return.
- **Report progress honestly.** List what was migrated and what remains, rather than claiming the codebase is standardized after a partial migration.

## Enforcing it with tooling

Rules that live only in people's heads drift. Encode them where possible:

- **Formatting:** Prettier, Biome, Black/Ruff format, gofmt. Run them in CI and pre-commit so style is never debated in review.
- **Linting:** ESLint/Biome/Ruff with shared config. Use `no-restricted-imports` (ESLint) or banned-API rules to block deprecated libraries and point to the replacement in the error message.
- **Types:** strict TypeScript or mypy/pyright settings shared through one base config.
- **Dependencies:** Renovate or Dependabot for updates on a regular cadence; `npm audit`/OSV in CI; optionally a dependency allowlist or review step for new packages.
- **Project structure:** shared packages for contracts and schemas, UI components and config, so they can't diverge across apps.
- **Templates and generators** for new modules, routes or components, so new code starts out conforming.

## Documenting decisions and exceptions

- Write each standard down where agents and people actually read it: `AGENTS.md`/`CLAUDE.md`, `CONTRIBUTING.md`, or a conventions doc. Give the rule, the reason, and the approved tool.
- Record significant choices as ADRs: context, decision, consequences, and the trigger for revisiting.
- **Exceptions are allowed but must be explicit:** a comment or ADR at the point of deviation explaining why the standard doesn't fit there. An undocumented exception becomes the next inconsistency someone copies.

## What to standardize first

Prioritize by how often developers touch it and how costly inconsistency is:

1. **Formatting and linting.** It's cheap, fully automatic, and ends style debates.
2. **Validation and API contracts** (request/response schemas, the error format). Inconsistency here causes bugs at system boundaries.
3. **Data access** (one ORM or query layer, one migration tool, one transaction pattern).
4. **Error handling and logging.** These determine whether failures are observable.
5. **Dates, money and IDs.** These are where subtle correctness bugs live.
6. **HTTP clients, UI component kit, test runner.** These matter for cognitive load and bundle size.
7. **Naming and file layout.** Document them and enforce them gradually; don't mass-rename files without a reason.
