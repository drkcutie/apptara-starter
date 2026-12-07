# apptara-starter

An anti-slop template for building products with AI coding agents. It's a monorepo: a Next.js web app, a Rust (Axum) API and PostgreSQL 19, with one example Feature (Notes). Its rules are enforced by deterministic checks, not written as instructions.

## Philosophy

**Good input, good output.** An agent copies whatever it finds in the codebase. If the codebase is consistent, strict and well structured, the agent's output is too. If it's loose, the agent's output is loose. So this template doesn't try to make agents behave by telling them how. It makes the codebase itself the input you want copied, and it rejects anything that drifts from it.

Four ideas follow from that:

- **Rules are checks, not prose.** Agents skip or misread rules written in a style guide or `CLAUDE.md`. Every rule here is a check that fails with a message naming the fix, for example "`unwrap()` is banned. Use `?` with a typed error instead." A rule that can't be checked isn't adopted.
- **Lint the nuances.** Beyond the usual lint rules, the checks enforce the small decisions agents get wrong: how a Feature is laid out, which folders may import which, what a file may be named, where database code may live, that a fix comes with a test.
- **Ban what rots and what lets you cheat.** Code comments go stale silently, so they're banned (ADR 0004). Escape hatches that switch a check off instead of satisfying it are banned too: `any`, `as`, `unwrap()`, `eslint-disable`, `#[allow]`. So are hacky fixes that hide a problem without removing its cause, such as reloading the page or waiting on a timer.
- **Standard structure over freedom.** Every Feature has the same fixed shape, the folder layout is fixed, and names follow one convention. That makes every Feature look like the Notes example, lets checks reason about the code, and leaves agents nothing to improvise.

The approach follows Lauren Tan's talk *All Code Is Slop (Except Mine)*: every time you correct an agent, turn the correction into a deterministic check; stop new occurrences first, then clean up old ones; and prove changes by running the app, not by reading the diff.

## How it works

Four layers, from fastest feedback to slowest:

| Layer | What it does | Where |
| --- | --- | --- |
| **Checks** | `pnpm check` runs every rule: ESLint, Clippy, ast-grep, Squawk (SQL migrations), Biome, rustfmt, plus custom checks for structure, imports and history. Each failure names the file and the fix. | `checks/` |
| **Guardrails** | Claude Code hooks lock the rules themselves: lint configs, `checks/`, the hooks, existing migrations and auth code can't be edited by an agent. After three failed check runs in a row, the agent must stop and ask instead of looping or weakening a check. | `.claude/settings.json`, `.claude/hooks/` |
| **Verification** | Each Feature has a Feature map written from the user's point of view and a typed driver. `pnpm verify` drives the running app as seeded test users and records evidence: screenshots, the accessibility tree, API reads and a Playwright trace. | `.claude/skills/verify/`, `apps/web/src/features/*/verify.ts` |
| **CI** | Runs the same commands as required stages, plus every Feature command end to end. A daily scheduled agent drives every Feature against staging and repairs Feature maps that have drifted. | `.github/workflows/` |

### What the checks cover

- **Language rules:** no `any`, non-null assertions, type assertions, `unwrap`/`expect`, `dbg!`, `as` casts, floating promises or skipped tests.
- **Structure:** a fixed shape for every Feature on both web and API, a fixed top-level layout, kebab-case file names, and no junk-drawer folders like `utils`, `common` or `lib`.
- **Boundaries:** Features never import each other, no deep imports, no imports between apps, the database library only in `repo.rs`, and React effects only in `@repo/react-effects`.
- **Hygiene:** no comments except `external: <url>`, no inline lint config, consistent naming and boolean prefixes, and migrations that are named correctly and safe to apply.
- **Process:** fix PRs must include a test or check change, PR titles follow Conventional Commits, and GitHub Actions are pinned to a commit hash.
- **Docs that can't drift:** every Feature has a Feature map and a driver, the map's commands exist in the driver, and the map is re-synced when Feature components change.

### How the checks are tested

Each custom rule has sample projects in `checks/samples/<rule>/`: `.pass` folders the rule must accept and `.fail` folders it must reject with its exact message. The checks test suite copies each sample into a temporary Git repo, runs `pnpm check` there and asserts the result, so a rule that silently stops working fails the tests. Rules that are plain ESLint or Clippy rules have no samples here, because those tools test their own rules upstream.

Lint findings no rule names still fail `pnpm check`, through the `lint-findings` rule, with the tool's own message.

## Advantages

- **Agent output you can trust without reading every line.** Whole classes of mistakes can't get past `pnpm check`, so review time goes on design, not on catching `any` and stray `console.log`s.
- **Feedback agents can act on.** Every failure says what is banned and what to use instead, so agents fix the cause instead of guessing.
- **Agents can't quietly weaken the rules.** The rules, hooks and configs are locked, and escape hatches are banned, so the only way past a failing check is to fix the code.
- **Consistency at any size.** The tenth Feature looks like the first, whoever or whatever wrote it.
- **Evidence instead of claims.** `pnpm verify` proves a change works in the running app, with artifacts a reviewer can open.
- **Same rules everywhere.** `pnpm check` behaves the same on your machine, for an agent and in CI.

## Guide

### Use the template

1. Create your repo: `gh repo create <owner>/<product> --private --template drkcutie/apptara-starter --clone`, or click **Use this template** on GitHub.
2. Replace `@drkcutie` in `.github/CODEOWNERS` with your product's owners, and rename `apptara-starter` in `package.json`, `GLOSSARY.md` and this README.
3. Install the prerequisites and set up `.env.local` (both below), then run `pnpm install`.
4. Install the skills plugin once per clone: `claude plugin install mattpocock-skills@claude-plugins-official --scope project`.
5. Apply the repo settings, create the GitHub Environments and set up the daily scheduled task (sections below).
6. Open a first PR and check every CI stage passes before building Features.

### Day-to-day workflow

1. **Build a Feature by copying Notes.** Web: `apps/web/src/features/notes/`. API: `apps/api/src/notes/`. The `add-feature-map` skill writes the Feature map and driver for a new Feature.
2. **Run `pnpm check` often.** Read each failure and apply the fix it names. Don't change the check.
3. **Run `pnpm turbo run build test typecheck`** for builds, tests and types.
4. **Prove behaviour changes with `pnpm verify`** before committing.
5. **Open a PR.** CI runs the same checks, then every Feature end to end.

### Add or change a rule

When you keep correcting agents for the same mistake, make it a rule:

1. Add one file in `checks/src/rules/<rule-id>.ts` with a message in the form "`<X>` is banned. Use `<Y>` instead." The `rule-messages` check enforces this format.
2. If the rule is your own logic, rather than a plain ESLint or Clippy rule, add `checks/samples/<rule-id>/` with at least one `.pass` and one `.fail` sample, plus an `expected-message.txt` file.
3. Run the checks tests (`pnpm --filter @repo/checks test`) and `pnpm check`.

`checks/` is locked for agents, so rule changes are human changes, reviewed by code owners.

### Key words

`GLOSSARY.md` defines the domain words: **Feature**, **Feature map**, **Invariant**, **Shared helper**, **Hacky fix** and **Escape hatch**. Design decisions and their reasons are in `docs/adr/`, and postponed ideas are in `docs/proposals.md`.

## Prerequisites

| Tool | Version |
| --- | --- |
| Node.js | 26.13.0 (`engines` in `package.json`) |
| pnpm | 12.18.0 (`packageManager`; `npm install --global pnpm@12.18.0`) |
| Rust | 1.99.1 with rustfmt and clippy (`rust-toolchain.toml`; rustup installs it) |
| sqlx-cli | 0.9.1, for `pnpm check:generated`: `cargo install sqlx-cli@0.9.1 --locked --no-default-features --features rustls,postgres` |
| Docker | Docker Engine with Compose v2.24 or later |
| GitHub CLI | `gh`, signed in, plus `jq` for the repo settings script |
| Claude Code | Current release |

## Local settings

Settings live in `.env.local` at the repo root, which Git ignores. `pnpm dev`, `pnpm seed` and `pnpm verify` read it, and `.env.example` lists every name the apps read.

```sh
APP_ENV=local
DATABASE_URL=postgres://apptara:apptara@localhost:5432/apptara
AUTH_DEV_URL=http://localhost:8081
WEB_URL=http://localhost:3000
VERIFY_API_URL=http://localhost:8080
SEED_ADMIN_PASSWORD=<any local password>
SEED_MEMBER_PASSWORD=<any local password>
AGENT_DB_READONLY_USER=agent_readonly
AGENT_DB_READONLY_PASSWORD=<any local password>
```

`APP_ENV` must not be `production`, because `pnpm seed` refuses to run there. The read-only role is what the Postgres MCP server in `.mcp.json` connects as, so export `AGENT_DB_READONLY_PASSWORD` in the shell that starts Claude Code. To move ports, set `DATABASE_PORT`, `API_PORT`, `WEB_PORT` and `AUTH_DEV_PORT`, and change the URLs to match.

## Run it

```sh
export API_URL=http://localhost:8080 AUTH_SIGN_IN_URL=http://localhost:8081/token
pnpm dev
```

`pnpm dev` starts PostgreSQL, the migrations, the dev token issuer `auth-dev` and the API through Docker Compose, plus the web app with `next dev`. Once the API is up, it runs `pnpm seed`. Seeding adds a welcome Note, creates `admin@test.local` and `member@test.local` with the seed passwords, creates the read-only database role, and saves sign-in sessions for `pnpm verify`. Sign in as either account and the Note is there. Run `pnpm seed` again when the sessions expire. The `verify` skill (`.claude/skills/verify/SKILL.md`) covers running the full stack in the background, as CI does.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm check` | Runs every lint rule and custom check. Each failure names its fix. |
| `pnpm typecheck` | Type-checks every package (`tsc`), plus Clippy for the API |
| `pnpm format` | Formats TypeScript and Rust |
| `pnpm lint` | Runs ESLint alone, with zero warnings allowed |
| `pnpm turbo run build test typecheck` | Builds, tests and type-checks the whole workspace |
| `pnpm verify <feature> <command>` | Drives one Feature command against the running stack and records evidence. `pnpm verify doctor` checks the setup. |
| `pnpm e2e` | Builds and starts the stack, seeds it, and runs every command of every Feature, as CI does |
| `pnpm check:generated` | Fails when generated code (the API client, the SQLx query cache) is stale. Regenerate it with `pnpm turbo run generate`. |
| `pnpm test:deploy` | Builds the production images and checks the production Compose stack locally |
| `pnpm run deploy:production v1.2.3` | Deploys a release tag to production |

`pnpm dev` doesn't run the checks, so rule violations don't stop the app from starting. Run `pnpm check`, or let CI catch them.

## Repository settings

Run this once per repo, as an admin: `.github/apply-repo-settings.sh [<owner>/<repo>]`. It allows squash merges only, deletes merged branches, and applies the `.github/rulesets/main.json` ruleset to `main` (required CI stages and code owner review).

- On a private repo owned by a personal account, rulesets need GitHub Pro, or the repo in a Team organization. On the Free plan, the script's ruleset call fails.
- GitHub never lets authors approve their own PRs, so a sole code owner can't merge changes to code-owned paths without a second owner or an admin bypass.

## GitHub Environments

Deploys run from two GitHub Environments: `staging`, deployed on every merge to `main`, and `production`, deployed by hand from a release tag. `docs/adr/0002-compose-deployment.md` covers server setup and the secrets and variables each Environment needs.

## Daily scheduled task

Each project has one Claude Code cloud scheduled task. Every day, it drives every Feature against staging, fixes Feature maps that have drifted, proposes deleting unlisted markdown, and writes a heartbeat to the open issue labelled `agent-heartbeat`. A scheduled task belongs to a single claude.ai account, so one person sets it up by hand, and its commits and PRs appear as that person. These steps were checked against https://code.claude.com/docs/en/routines and https://code.claude.com/docs/en/cloud-environments on 2026-12-07.

Create it at https://claude.ai/code/routines (or with `/schedule` in Claude Code), using these values:

| Setting | Value |
| --- | --- |
| Name | `<repo> daily maintenance` |
| Instructions (prompt) | The full contents of `.claude/scheduled-task/prompt.md` |
| Repositories | This repository only. Runs start from the default branch, `main`, and push to `claude/` branches. |
| Trigger | Schedule, then **Custom** in the edit dialog with the cron `23 2 * * *` (02:23 UTC daily; five-field cron is UTC) |
| Model | The default model |
| Connectors | Remove all. The task uses GitHub through `gh api` only. |
| Cloud environment | A new environment named `<repo>-daily`, set up as below |

Cloud environment (**Edit cloud environment** dialog):

| Setting | Value |
| --- | --- |
| Network access | **Limited**, with **Allow package managers** checked (covers npm, crates.io, nodejs.org, rustup and GitHub) |
| Allowed domains | `<staging domain>`, `cdn.playwright.dev`, `playwright.download.prss.microsoft.com` |
| Environment variables | `GITHUB_REPOSITORY=<owner>/<repo>`, `WEB_URL=https://<staging domain>`, `VERIFY_API_URL=https://<staging domain>/api`, `SEED_ADMIN_PASSWORD=<staging admin test-account password>`, `SEED_MEMBER_PASSWORD=<staging member test-account password>` |
| Setup script | The full contents of `.claude/scheduled-task/setup.sh`. It installs Node.js 26.13.0, pnpm 12.18.0 and the Rust toolchain, and its result is cached for about seven days. |

After saving, click **Run now** once and check that the `agent-heartbeat` issue shows the run.

Three things watch the task:

- `.github/workflows/watchdog.yml` runs `pnpm watchdog` daily at 15:37 UTC, without AI. It fails when no heartbeat exists, when the heartbeat is older than 36 hours, when the task reported `blocked` twice in a row, or when the task drove fewer Features than there are `apps/web/src/features/*/verify.ts` drivers. Run it by hand with `gh workflow run watchdog.yml`.
- Each Claude Code session warns at startup when the heartbeat is missing or older than 36 hours.
- If the account's GitHub connection lapses, runs are skipped for up to 72 hours, then the task turns off. Reconnect GitHub and turn the task back on.

The heartbeat is the issue body, which `pnpm heartbeat` replaces on every run. Editing an issue body sends no notifications.
