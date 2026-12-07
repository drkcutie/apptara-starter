# Every Feature has a fixed shape, and its boundaries are checked

Code is organised by Feature, and every Feature has the same required parts: in the web app `features/<feature>/` holds exactly `index.ts`, `components/<component>.tsx`, `api/<verb>-<thing>.ts` and `verify.ts`; in the API `apps/api/src/<feature>/` holds `mod.rs`, `routes/`, `service.rs`, `repo.rs`, `model.rs` and `error.rs`. Agents copy whatever layout they find, so a free layout drifts per Feature; a fixed shape makes every Feature look like the Notes example and lets checks reason about it. Boundaries are custom checks over one code map rather than an ESLint boundaries plugin, so the same rules cover TypeScript and Rust with one message format.

## Boundaries

- Features never import each other; routes compose Features through each Feature's `index.ts`.
- A Shared helper must be used by at least two Features, and junk-drawer names such as `utils`, `common` and `lib` are banned.
- The database library (sqlx) appears only in a Feature's `repo.rs`.
- React effects, effect-hook libraries and browser timers appear only in `packages/react-effects` (`@repo/react-effects`); Features use its reviewed hooks, derive values during render, or do the work in event handlers.

## Consequences

- Adding a Feature means creating every required part, including a Feature map and driver (ADR 0006); `pnpm verify add-feature-map` writes the starters.
- Small Features carry files they barely need; that cost buys uniformity.
- Code used by one Feature stays in that Feature until a second one needs it.
