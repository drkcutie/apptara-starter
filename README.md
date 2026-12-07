<h1 align="center">apptara-starter</h1>

<p align="center">
  <b>An anti-slop template for building products with AI coding agents.</b><br>
  Next.js, Rust (Axum) and PostgreSQL in one monorepo, where every rule is a deterministic check<br>
  that fails with the fix. Good input, good output.
</p>

<p align="center">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-web-000000?style=flat-square&logo=nextdotjs">
  <img alt="Rust · Axum" src="https://img.shields.io/badge/Rust-Axum-b7410e?style=flat-square&logo=rust">
  <img alt="PostgreSQL 19" src="https://img.shields.io/badge/PostgreSQL-19-336791?style=flat-square&logo=postgresql&logoColor=white">
  <img alt="Built for Claude Code" src="https://img.shields.io/badge/built%20for-Claude%20Code-d97757?style=flat-square&logo=claude&logoColor=white">
  <img alt="Rules: 58 checks" src="https://img.shields.io/badge/rules-58%20checks-2f7bf5?style=flat-square">
</p>

<p align="center">
  <a href="#philosophy">Philosophy</a> ·
  <a href="#what-it-catches">What it catches</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#get-started">Get started</a> ·
  <a href="#commands">Commands</a> ·
  <a href="#add-a-rule">Add a rule</a> ·
  <a href="#documentation">Docs</a>
</p>

<br>

<table>
  <tr>
    <td width="25%" valign="top">
      <h3>🧱 Checks, not prose</h3>
      Every rule is code. Agents skip instructions in a style guide; they can't skip a check that fails the build.
    </td>
    <td width="25%" valign="top">
      <h3>🎯 Fails with the fix</h3>
      Every failure names the file, what is banned, and what to use instead, so agents fix the cause instead of guessing.
    </td>
    <td width="25%" valign="top">
      <h3>🔒 Rules agents can't bend</h3>
      Lint configs, checks, hooks, migrations and auth code are locked against agent edits. Escape hatches are banned.
    </td>
    <td width="25%" valign="top">
      <h3>🧪 Proven in the running app</h3>
      Every Feature has a typed driver. <code>pnpm verify</code> drives the real app and records evidence a reviewer can open.
    </td>
  </tr>
</table>

## Philosophy

**Good input, good output.** An agent copies whatever it finds in the codebase. If the codebase is consistent, strict and well structured, the agent's output is too. If it's loose, the agent's output is loose. So this template doesn't try to make agents behave by telling them how. It makes the codebase itself the input you want copied, and it rejects anything that drifts from it.

- **Rules are checks, not prose.** A rule that can't be expressed as a check isn't adopted. `CLAUDE.md` lists commands, not rules.
- **Lint the nuances.** Beyond the usual lint rules, the checks enforce the small decisions agents get wrong: how a Feature is laid out, which folders may import which, what a file may be named, where database code may live, and that a fix comes with a test.
- **Ban what rots and what lets you cheat.** Code comments go stale silently, so they're banned. Escape hatches that switch a check off instead of satisfying it are banned too: `any`, `as`, `unwrap()`, `eslint-disable`, `#[allow]`. So are hacky fixes that hide a problem instead of removing it, such as reloading the page or waiting on a timer.
- **Standard structure over freedom.** Every Feature has the same fixed shape, the folder layout is fixed, and names follow one convention. Every Feature looks like the Notes example, which leaves agents nothing to improvise.

The approach follows Lauren Tan's talk *All Code Is Slop (Except Mine)*: every time you correct an agent, turn the correction into a deterministic check; stop new occurrences first, then clean up old ones; and prove changes by running the app, not by reading the diff.

## What it catches

<table>
  <tr>
    <td width="33%" valign="top">
      <h4>🚫 Escape hatches</h4>
      <code>any</code> · non-null <code>!</code> · <code>as</code> assertions · <code>@ts-ignore</code> · <code>eslint-disable</code> · <code>unwrap()</code> · <code>expect()</code> · <code>as</code> casts · <code>#[allow]</code> · <code>#[ignore]</code> tests · skipped tests · ignored <code>Result</code>s
    </td>
    <td width="33%" valign="top">
      <h4>🩹 Hacky fixes</h4>
      Page reloads · forced re-renders · hydration-warning suppression · direct DOM access · <code>sleep</code> in Rust · <code>Box::leak</code> · <code>console.log</code> · <code>dbg!</code> and <code>println!</code> · floating promises
    </td>
    <td width="33%" valign="top">
      <h4>🗂️ Structure</h4>
      A fixed shape for every Feature on web and API · a fixed top-level layout · kebab-case files · no <code>utils</code>, <code>common</code> or <code>lib</code> junk drawers · Shared helpers used by at least two Features
    </td>
  </tr>
  <tr>
    <td width="33%" valign="top">
      <h4>🧭 Boundaries</h4>
      Features never import each other · no deep imports · no imports between apps · no database or server code in the web app · <code>sqlx</code> only in <code>repo.rs</code> · React effects only in <code>@repo/react-effects</code>
    </td>
    <td width="33%" valign="top">
      <h4>🧹 Hygiene</h4>
      No comments except <code>external: &lt;url&gt;</code> · naming and boolean prefixes · no vague names · Biome and rustfmt formatting · safe, well-named SQL migrations (Squawk)
    </td>
    <td width="33%" valign="top">
      <h4>🔁 Process and docs</h4>
      Fix PRs need a test · Conventional Commit PR titles · GitHub Actions pinned to a commit hash · every Feature has a map and driver · maps re-sync when components change
    </td>
  </tr>
</table>

Every failure reads the same way: the rule, the place, what's banned and what to use instead.

```console
$ pnpm check
comments: apps/web/src/features/notes/api/list-notes.ts:3: Comments are banned. Use clear names, attributes for API descriptions, or a single `// external: <url>` line (`-- external: <url>` in SQL) pointing to an upstream constraint instead, for example `// external: https://github.com/vercel/next.js/issues/58597`.
feature-imports-feature: apps/web/src/features/notes/api/list-notes.ts imports @/features/bookings: Importing one Feature from another is banned. Use a Next.js route that composes both Features' index.ts instead, or move the shared code into a Shared helper or its own Feature.
ts-no-page-reload: apps/web/src/features/notes/components/note-list.tsx:12: Page reloads (`location.reload()`) are banned. Use a state update, or `router.refresh()` from `next/navigation` to re-fetch server data, instead.
```

## How it works

Four layers, from fastest feedback to slowest:

| Layer | What it does | Where |
| --- | --- | --- |
| **Checks** | `pnpm check` runs every rule: ESLint, Clippy, ast-grep, Squawk, Biome, rustfmt, plus custom checks for structure, imports and history. | `checks/` |
| **Guardrails** | Claude Code hooks lock the rules themselves against agent edits. After three failed check runs in a row, the agent must stop and ask instead of looping or weakening a check. | `.claude/settings.json`, `.claude/hooks/` |
| **Verification** | Each Feature has a Feature map written from the user's point of view and a typed driver. `pnpm verify` drives the running app as seeded test users and records screenshots, the accessibility tree, API reads and a Playwright trace. | `.claude/skills/verify/`, `apps/web/src/features/*/verify.ts` |
| **CI** | Runs the same commands as required stages, plus every Feature end to end. A daily scheduled agent drives every Feature against staging and repairs drifted Feature maps. | `.github/workflows/` |

### Under the hood

- **One entry point:** each rule is one file in `checks/src/rules/`. Lint findings that no rule names still fail `pnpm check`, with the tool's own message.
- **Checks that are tested:** every custom rule has `.pass` and `.fail` sample projects in `checks/samples/<rule>/`. The test suite runs `pnpm check` on each sample in a temporary Git repo, so a rule that silently stops working fails the build. Plain ESLint and Clippy rules are tested upstream.
- **Messages that are checked:** the `rule-messages` meta-check makes every message read "`<X>` is banned. Use `<Y>` instead."
- **One import map, two languages:** the boundary rules read TypeScript and Rust imports through one code map, so the same rules and messages cover both.
- **Types across the boundary:** the API's OpenAPI spec (utoipa) generates the TypeScript client, and CI fails when it's stale.
- **Same rules everywhere:** `pnpm check` behaves the same on your machine, for an agent and in CI.

## Get started

```sh
gh repo create <owner>/<product> --private --template drkcutie/apptara-starter --clone
cd <product>
pnpm install
claude plugin install mattpocock-skills@claude-plugins-official --scope project
cp .env.example .env.local   # then fill it in, see Local settings below
pnpm dev
```

Then:

1. Replace `@drkcutie` in `.github/CODEOWNERS` with your owners, and rename `apptara-starter` in `package.json`, `GLOSSARY.md` and this README.
2. Apply the [repository settings](#repository-settings), create the [GitHub Environments](#github-environments) and set up the [daily scheduled task](#daily-scheduled-task).
3. Open a first PR and check that every CI stage passes before building Features.

### Day-to-day workflow

1. **Build a Feature by copying Notes:** `apps/web/src/features/notes/` and `apps/api/src/notes/`. The `add-feature-map` skill writes the Feature map and driver.
2. **Run `pnpm check` often.** Apply the fix each failure names. Don't change the check.
3. **Run `pnpm turbo run build test typecheck`** for builds, tests and types.
4. **Prove behaviour changes with `pnpm verify`** before committing.
5. **Open a PR.** CI runs the same checks, then every Feature end to end.

<details>
<summary><b>Prerequisites</b></summary>

| Tool | Version |
| --- | --- |
| Node.js | 26.13.0 (`engines` in `package.json`) |
| pnpm | 12.18.0 (`packageManager`; `npm install --global pnpm@12.18.0`) |
| Rust | 1.99.1 with rustfmt and clippy (`rust-toolchain.toml`; rustup installs it) |
| sqlx-cli | 0.9.1, for `pnpm check:generated`: `cargo install sqlx-cli@0.9.1 --locked --no-default-features --features rustls,postgres` |
| Docker | Docker Engine with Compose v2.24 or later |
| GitHub CLI | `gh`, signed in, plus `jq` for the repo settings script |
| Claude Code | Current release |

</details>

<details>
<summary><b>Local settings</b></summary>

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

</details>

<details>
<summary><b>What <code>pnpm dev</code> starts</b></summary>

```sh
export API_URL=http://localhost:8080 AUTH_SIGN_IN_URL=http://localhost:8081/token
pnpm dev
```

`pnpm dev` starts PostgreSQL, the migrations, the dev token issuer `auth-dev` and the API through Docker Compose, plus the web app with `next dev`. Once the API is up, it runs `pnpm seed`. Seeding adds a welcome Note, creates `admin@test.local` and `member@test.local` with the seed passwords, creates the read-only database role, and saves sign-in sessions for `pnpm verify`. Sign in as either account and the Note is there. Run `pnpm seed` again when the sessions expire. The `verify` skill (`.claude/skills/verify/SKILL.md`) covers running the full stack in the background, as CI does.

`pnpm dev` doesn't run the checks, so rule violations don't stop the app from starting. Run `pnpm check`, or let CI catch them.

</details>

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

## Add a rule

When you keep correcting agents for the same mistake, make it a rule:

1. Add one file in `checks/src/rules/<rule-id>.ts` with a message in the form "`<X>` is banned. Use `<Y>` instead."
2. If the rule is your own logic, rather than a plain ESLint or Clippy rule, add `checks/samples/<rule-id>/` with at least one `.pass` and one `.fail` sample, plus an `expected-message.txt` file.
3. Run `pnpm --filter @repo/checks test` and `pnpm check`.

> [!IMPORTANT]
> `checks/` is locked for agents. Rule changes are human changes, reviewed by code owners. When a check blocks an agent, the agent stops and asks you instead of editing the rule.

## Deploy and operate

<details>
<summary><b>Repository settings</b></summary>

Run this once per repo, as an admin: `.github/apply-repo-settings.sh [<owner>/<repo>]`. It allows squash merges only, deletes merged branches, and applies the `.github/rulesets/main.json` ruleset to `main` (required CI stages and code owner review).

- On a private repo owned by a personal account, rulesets need GitHub Pro, or the repo in a Team organization. On the Free plan, the script's ruleset call fails.
- GitHub never lets authors approve their own PRs, so a sole code owner can't merge changes to code-owned paths without a second owner or an admin bypass.

</details>

<details>
<summary><b>GitHub Environments</b></summary>

Deploys run from two GitHub Environments: `staging`, deployed on every merge to `main`, and `production`, deployed by hand from a release tag. `docs/adr/0002-compose-deployment.md` covers server setup and the secrets and variables each Environment needs.

</details>

<details>
<summary><b>Daily scheduled task</b></summary>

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

</details>

## Documentation

- [`GLOSSARY.md`](GLOSSARY.md) defines the domain words: **Feature**, **Feature map**, **Invariant**, **Shared helper**, **Hacky fix** and **Escape hatch**.
- [`docs/adr/`](docs/adr/) holds the decisions and their reasons: [Rust backend](docs/adr/0001-rust-backend.md), [Compose deployment](docs/adr/0002-compose-deployment.md), [checks over prose](docs/adr/0003-checks-over-prose.md), [the comment ban](docs/adr/0004-comment-ban.md), [Feature shapes and boundaries](docs/adr/0005-feature-shapes-and-boundaries.md) and [Feature maps and typed drivers](docs/adr/0006-feature-maps-and-typed-drivers.md).
- [`docs/proposals.md`](docs/proposals.md) lists postponed ideas.
