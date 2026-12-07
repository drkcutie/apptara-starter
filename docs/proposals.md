# Proposals

Decisions not yet made, and ideas deliberately postponed. When an item is decided, delete it here and record it in code, `GLOSSARY.md`, or `docs/adr/`.

## Open questions

- **Staging test accounts for the daily scheduled task.** The task cannot sign in to staging: `pnpm seed` needs direct database access and the local `auth-dev` issuer, and staging has neither. Each project needs a strategy for staging test accounts (and their sessions) before the task can drive Features there.

## Postponed

| ID | Proposal | Revisit when |
|---|---|---|
| Q2 | `create-apptara` CLI generator instead of a GitHub template repo | After about three projects use the template |
| DP2c+ | Automatic production deploys on release tags (staging is already automatic) | After the pipeline has a track record |
| Q10b+ | Managed PostgreSQL instead of the compose `postgres` service | When backups or load outgrow one server |
| CU3+ | Auto-merge without human review for low-risk paths | After the checks have a track record |
| CU4 | Agents that push fixes for their own CI failures | After real projects run on the template |
| LT5 | Weekly "gardener" job removing duplicated or deprecated patterns | After the first real project |
| LT7 | Statecharts and property-based UI tests (formal verification skills ship with the template, unused by default) | When a specific feature needs them |
| — | A Rust service for a measured hot path beyond the main API | When profiling shows a need |
| — | Move the API off `chrono` to `time` or `jiff` (RUSTSEC-2026-0543 is ignored in `deny.toml` and in `.github/osv-scanner.toml`, whose ignore expires 2027-03-07) | Before 2027-03-07, or when sqlx drops `chrono` |
| — | Role-based authorization in the API (tokens already carry `role`, unused) | When a Feature needs admin-only actions |

## Rejected

| ID | Proposal | Why |
|---|---|---|
| CI3 | Renovate weekly dependency PRs | Over-engineering; versions are bumped by hand |
| Q10 | Vercel for the web app | All apps deploy as containers with Docker Compose |
| CU1 | AI review bot on every PR | Not needed |
| LT6 | Vendoring the rest of Lauren Tan's pstack (its verification skills are vendored) | Prose is weaker than checks; ideas get turned into lint instead |
