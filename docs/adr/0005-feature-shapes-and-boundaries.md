# Every Feature has a fixed shape, and its boundaries are checked

Code is organised by Feature, and every Feature has the same required parts: in the web app `features/<feature>/` holds exactly `index.ts`, `components/<component>.tsx`, `api/<verb>-<thing>.ts` and `verify.ts`; in the API `apps/api/src/<feature>/` holds `mod.rs`, `routes/`, `service.rs`, `repo.rs`, `model.rs` and `error.rs`. Agents copy whatever layout they find, so a free layout drifts per Feature; a fixed shape makes every Feature look like the Notes example and lets checks reason about it. TypeScript import boundaries are dependency-cruiser rules in `checks/dependency-cruiser/config.ts`, one readable file whose rule names are the check ids and whose comments are the messages. Rust has no stable tool for module-level import rules, so Rust Features are not checked for importing each other; clippy and ast-grep cover Rust hacks instead, and sqlx stays confined to `repo.rs`.

## Boundaries

- Features never import each other; routes compose Features through each Feature's `index.ts`. Checked for TypeScript only.
- A Shared helper must be used by at least two Features, and junk-drawer names such as `utils`, `common` and `lib` are banned.
- The database library (sqlx) appears only in a Feature's `repo.rs`.
- React effects, effect-hook libraries and browser timers appear only in `packages/react-effects` (`@repo/react-effects`), a package created when the first one is needed; until then Features derive values during render or do the work in event handlers.

## Consequences

- Adding a Feature means creating every required part, including a Feature map and driver (ADR 0006); `pnpm verify add-feature-map` writes the starters.
- Small Features carry files they barely need; that cost buys uniformity.
- Code used by one Feature stays in that Feature until a second one needs it.
