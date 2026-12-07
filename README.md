# apptara-starter

The company template every new product repo starts from: a Next.js web app, a Rust (Axum) API and PostgreSQL 19 in one monorepo, with one example Feature (Notes) and the company's rules enforced by checks. Words such as Feature and Feature map are defined in `GLOSSARY.md`; decisions are in `docs/adr/`; postponed ideas are in `docs/proposals.md`.

## Start a product from the template

1. Create the repo: `gh repo create <owner>/<product> --private --template drkcutie/apptara-starter --clone`, or **Use this template** on GitHub.
2. Replace `@drkcutie` in `.github/CODEOWNERS` with the product's owners, and rename `apptara-starter` in `package.json`, `GLOSSARY.md` and this README.
3. Install the prerequisites and set up `.env.local` (below), then run `pnpm install`.
4. Install the skills plugin once per clone: `claude plugin install mattpocock-skills@claude-plugins-official --scope project`.
5. Apply the repo settings, create the GitHub Environments and set up the daily scheduled task (sections below).
6. Open a first PR and check every CI stage passes before building Features.

The template repo itself is marked as a GitHub template with `gh repo edit drkcutie/apptara-starter --template`.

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

Settings live in `.env.local` at the repo root (gitignored). `pnpm seed` and `pnpm verify` read it; `.env.example` lists every name the apps read.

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

`APP_ENV` must not be `production`; `pnpm seed` refuses to run there. The read-only role is what the Postgres MCP server in `.mcp.json` connects as; export `AGENT_DB_READONLY_PASSWORD` in the shell that starts Claude Code. To move ports, set `DATABASE_PORT`, `API_PORT`, `WEB_PORT` and `AUTH_DEV_PORT` and change the URLs to match.

## Run it

```sh
set -a; . ./.env.local; set +a
export API_URL=http://localhost:8080 AUTH_SIGN_IN_URL=http://localhost:8081/token
pnpm dev
```

`pnpm dev` starts PostgreSQL, migrations, the dev token issuer `auth-dev` and the API through Docker Compose, and the web app with `next dev`. Once the API is up it runs `pnpm seed`, which adds a welcome Note and creates `admin@test.local` and `member@test.local` with the seed passwords, the read-only database role, and saved sign-in sessions for `pnpm verify`; sign in as either account and the Note is there. Run `pnpm seed` again when sessions expire. The `verify` skill (`.claude/skills/verify/SKILL.md`) covers running the full stack detached, as CI does.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm check` | Every lint rule and custom check; each failure names its fix |
| `pnpm format` | Formats TypeScript and Rust |
| `pnpm lint` | ESLint alone, zero warnings allowed |
| `pnpm turbo run build test typecheck` | Build, tests and types across the workspace |
| `pnpm verify <feature> <command>` | Drives one Feature command against the running stack and records evidence; `pnpm verify doctor` checks the setup |
| `pnpm e2e` | Builds and starts the stack, seeds, and runs every command of every Feature, as CI does |
| `pnpm check:generated` | Fails when generated code (API client, SQLx query cache) is stale; regenerate with `pnpm turbo run generate` |
| `pnpm test:deploy` | Builds the production images and checks the production Compose stack locally |
| `pnpm run deploy:production v1.2.3` | Deploys a release tag to production |

## Repository settings

Run once per repo, as an admin: `.github/apply-repo-settings.sh [<owner>/<repo>]`. It allows squash merges only, deletes merged branches and applies the `.github/rulesets/main.json` ruleset to `main` (required CI stages, code owner review).

- Rulesets on a private repo owned by a personal account need GitHub Pro (or the repo in a Team organization); on Free the script's ruleset call fails.
- GitHub never lets the author approve their own PR, so a sole code owner cannot merge changes to code-owned paths without a second owner or an admin bypass.

## GitHub Environments

Deploys run from GitHub Environments `staging` (deployed on every merge to `main`) and `production` (deployed by hand from a release tag). Server setup and the secrets and variables each Environment needs are listed in `docs/adr/0002-compose-deployment.md`.

## Daily scheduled task

One Claude Code cloud scheduled task per project drives every Feature against staging, fixes drifted Feature maps, proposes deleting unlisted markdown, and writes a heartbeat to the open issue labelled `agent-heartbeat`. Scheduled tasks belong to one claude.ai account, so one person sets it up by hand; its commits and PRs appear as that person. Setup was checked against https://code.claude.com/docs/en/routines and https://code.claude.com/docs/en/cloud-environments on 2026-12-07.

Create it at https://claude.ai/code/routines (or `/schedule` in Claude Code) with these values:

| Setting | Value |
| --- | --- |
| Name | `<repo> daily maintenance` |
| Instructions (prompt) | The full contents of `.claude/scheduled-task/prompt.md` |
| Repositories | This repository only. Runs start from the default branch, `main`, and push to `claude/` branches |
| Trigger | Schedule, then **Custom** in the edit dialog with the cron `23 2 * * *` (02:23 UTC daily; five-field cron is UTC) |
| Model | The default model |
| Connectors | Remove all; the task uses GitHub through `gh api` only |
| Cloud environment | A new environment named `<repo>-daily`, set up as below |

Cloud environment (**Edit cloud environment** dialog):

| Setting | Value |
| --- | --- |
| Network access | **Limited**, with **Allow package managers** checked (covers npm, crates.io, nodejs.org, rustup and GitHub) |
| Allowed domains | `<staging domain>`, `cdn.playwright.dev`, `playwright.download.prss.microsoft.com` |
| Environment variables | `GITHUB_REPOSITORY=<owner>/<repo>`, `WEB_URL=https://<staging domain>`, `VERIFY_API_URL=https://<staging domain>/api`, `SEED_ADMIN_PASSWORD=<staging admin test-account password>`, `SEED_MEMBER_PASSWORD=<staging member test-account password>` |
| Setup script | The full contents of `.claude/scheduled-task/setup.sh` (installs Node.js 26.13.0, pnpm 12.18.0 and the Rust toolchain; cached about seven days) |

After saving, use **Run now** once and check that the `agent-heartbeat` issue shows the run.

What watches it:

- `.github/workflows/watchdog.yml` runs `pnpm watchdog` daily at 15:37 UTC without AI. It fails when no heartbeat exists, the heartbeat is older than 36 hours, the task reported `blocked` twice in a row, or it drove fewer Features than `apps/web/src/features/*/verify.ts` drivers exist. Run it by hand with `gh workflow run watchdog.yml`.
- Each Claude Code session start warns when the heartbeat is missing or older than 36 hours.
- If the account's GitHub connection lapses, runs are skipped for up to 72 hours and then the task turns off; reconnect GitHub and turn it back on.

The heartbeat is the issue body, replaced by `pnpm heartbeat` on every run; editing a body sends no notifications.
