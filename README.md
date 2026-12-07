<h1 align="center">apptara-starter</h1>

<p align="center">
  <b>A starter project that stops AI coding agents from writing sloppy code.</b><br>
  Every rule is a check. When a check fails, it tells you how to fix it.<br>
  Good input, good output.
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
  <a href="#supported-agents">Agents</a> ·
  <a href="#get-started">Get started</a> ·
  <a href="#commands">Commands</a> ·
  <a href="#add-a-rule">Add a rule</a> ·
  <a href="#documentation">Docs</a>
</p>

<br>

<table>
  <tr>
    <td width="25%" valign="top">
      <h3>🧱 Checks, not notes</h3>
      AI agents skip written rules. They can't skip a check that fails.
    </td>
    <td width="25%" valign="top">
      <h3>🎯 Every error shows the fix</h3>
      Each error says what's wrong and what to do instead. No guessing.
    </td>
    <td width="25%" valign="top">
      <h3>🔒 Agents can't change the rules</h3>
      The rules are locked. Agents can't turn a check off to make it pass.
    </td>
    <td width="25%" valign="top">
      <h3>🧪 Proof, not promises</h3>
      Agents test changes in the real running app and save screenshots as proof.
    </td>
  </tr>
</table>

## Philosophy

**A clean codebase is the best prompt.**

AI agents learn from your code more than from your instructions. Every file they open teaches them how to write the next one. Clean code in, clean code out. Messy code in, messy code out.

So the goal is simple: **keep the codebase clean, so it's always good input.** That comes down to five things.

**1. Folder structure**

- Every Feature has the same folders and files. Notes is the example to copy.
- The top of the repo has a fixed layout: `apps/`, `packages/`, `crates/`, `checks/`, `docs/`.
- No junk folders like `utils/`, `common/` or `lib/`. Every folder is named for what it does.

The agent never has to guess where a file goes. There's one right place.

**2. Architecture**

- Features don't reach into each other. Pages combine them.
- Shared code lives in clearly named helpers that at least two Features use.
- Each layer has one job. In the API: routes handle requests, the service holds the logic, the repo talks to the database.

**3. API design**

- The Rust API owns the database. The web app never touches it.
- The web app talks to the API only through a generated, typed client. If the API changes and the client isn't regenerated, CI fails.
- Errors are typed and handled, not ignored or crashed on.

The agent can't wire things together the wrong way, because there's only one way.

**4. Nuances**

Agents get the big picture right and the small details wrong. So the small details are checked too:

- File names are kebab-case. Booleans start with `is`, `has`, `can` or `should`.
- No vague names like `data`, `temp` or `result`.
- No comments. They go out of date. Names and tests explain the code instead.
- Bug fixes come with a test. Pull request titles follow one format.

**5. No quick fixes**

A quick fix makes a problem disappear without fixing it. Agents love them. They're all banned:

- **Turning a check off:** `any`, `@ts-ignore`, `eslint-disable`, `#[allow]`
- **Hiding a bug:** reloading the page, waiting on a timer, hiding a warning
- **Crashing instead of handling an error:** `unwrap()`, `expect()`

The only way past a failing check is to fix the real problem.

**All of this is enforced by checks.** None of it is just written down and hoped for. If a rule matters, it fails the build. That's how the codebase stays clean no matter who, or what, writes the next line.

This follows Lauren Tan's talk *All Code Is Slop (Except Mine)*: every time you fix an agent's mistake, turn it into a check, so it never happens again.

## What it catches

| The mistake | Example | What to do instead |
| --- | --- | --- |
| **Turning a check off** | `any`, `@ts-ignore`, `eslint-disable` | Fix the real type or the real problem |
| **Crashing on errors** | `unwrap()`, `expect()` in Rust | Handle the error with `?` or `match` |
| **Hiding a bug** | `location.reload()`, waiting on a timer | Fix the cause, like updating state |
| **Leftover debugging** | `console.log`, `dbg!` | Delete it, or use the logger |
| **Comments** | `// this works for now` | A clear name, or a test |
| **Parts reaching into each other** | Notes importing from Bookings | Combine them in a page, or share a helper |
| **Database code in the wrong place** | SQL in a route or the web app | Only in the part's `repo.rs` |
| **Junk folders** | `utils/`, `common/`, `lib/` | A folder named for what it does |
| **Bug fix with no test** | A `fix:` pull request with no test | Add a test that fails without the fix |

When a check fails, it tells you exactly what to do. For example, if an agent writes `location.reload()`, it sees:

> Page reloads are banned. Use a state update, or `router.refresh()`, instead.

## How it works

Four layers. Each one catches what the last one missed.

| Layer | What it does |
| --- | --- |
| **1. Checks** | `pnpm check` runs all 58 rules and tells you exactly what to fix. |
| **2. Locks** | Agents can't edit the rules. If a check fails 3 times in a row, the agent must stop and ask you. |
| **3. Proof** | `pnpm verify` clicks through the real app like a user and saves screenshots. |
| **4. CI** | GitHub runs the same checks on every pull request. Nothing bad gets merged. |

### Under the hood

- **One file per rule.** All rules live in `checks/src/rules/`.
- **The checks are tested too.** Each rule has good and bad example projects in `checks/samples/`. If a rule stops working, a test fails.
- **Every error message has the same shape:** "`X` is banned. Use `Y` instead."
- **Works the same everywhere.** On your laptop, for an agent and in CI.

## Supported agents

| Agent | Support | What you get |
| --- | --- | --- |
| **Claude Code** | ✅ Full | Everything: checks, locks, skills and the daily auto-check. |
| **Other agents** (Codex, Cursor, Copilot, Gemini CLI and more) | ⚠️ Checks only | The checks and CI work. The locks and skills don't. |

The checks are what matter most, and they work with any agent. Whoever wrote the code, the same checks catch the same mistakes.

## Get started

```sh
gh repo create <owner>/<product> --private --template drkcutie/apptara-starter --clone
cd <product>
pnpm install
claude plugin install mattpocock-skills@claude-plugins-official --scope project
cp .env.example .env.local   # then fill it in, see "Local settings" below
pnpm dev
```

Then:

1. Put your name in `.github/CODEOWNERS` instead of `@drkcutie`.
2. Run the [repo settings](#deploy-and-operate) script and set up deploys.
3. Open a first pull request and make sure everything passes.

### Every day

1. **Copy the Notes example** to build something new. The `add-feature-map` skill sets up the testing for it.
2. **Run `pnpm check` often.** Fix what it says. Don't change the check.
3. **Run `pnpm typecheck`** to catch type errors.
4. **Run `pnpm verify`** to prove your change works in the real app.
5. **Open a pull request.** CI checks everything again.

<details>
<summary><b>What you need installed</b></summary>

| Tool | Version |
| --- | --- |
| Node.js | 26.13.0 |
| pnpm | 12.18.0 (`npm install --global pnpm@12.18.0`) |
| Rust | 1.99.1 (rustup installs it for you) |
| sqlx-cli | 0.9.1: `cargo install sqlx-cli@0.9.1 --locked --no-default-features --features rustls,postgres` |
| Docker | With Compose v2.24 or newer |
| GitHub CLI | `gh`, signed in, plus `jq` |
| Claude Code | Latest |

</details>

<details>
<summary><b>Local settings</b></summary>

Put your settings in `.env.local` at the top of the repo. Git ignores this file. `.env.example` lists every setting.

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

- Never set `APP_ENV` to `production` here.
- Claude uses `AGENT_DB_READONLY_PASSWORD` to read the database without changing it. Export it before you start Claude Code.
- Want different ports? Set `DATABASE_PORT`, `API_PORT`, `WEB_PORT` or `AUTH_DEV_PORT`, and update the URLs.

</details>

<details>
<summary><b>What <code>pnpm dev</code> does</b></summary>

```sh
export API_URL=http://localhost:8080 AUTH_SIGN_IN_URL=http://localhost:8081/token
pnpm dev
```

It starts everything: the database, the API and the web app. Then it adds test data:

- A welcome note
- Two test accounts: `admin@test.local` and `member@test.local` (using your seed passwords)

Sign in with either account and you'll see the note. If you get signed out later, run `pnpm seed` again.

`pnpm dev` doesn't run the checks. Run `pnpm check` yourself, or let CI catch problems.

</details>

## Commands

| Command | What it does |
| --- | --- |
| `pnpm check` | Runs every rule. Tells you how to fix each problem. |
| `pnpm typecheck` | Finds type errors |
| `pnpm format` | Formats your code |
| `pnpm lint` | Runs ESLint only |
| `pnpm turbo run build test typecheck` | Builds, tests and type-checks everything |
| `pnpm verify <feature> <command>` | Tests one part of the real app and saves proof. `pnpm verify doctor` checks your setup. |
| `pnpm e2e` | Tests every part of the app, start to finish, like CI does |
| `pnpm check:generated` | Fails if generated code is out of date. Fix it with `pnpm turbo run generate`. |
| `pnpm test:deploy` | Tests the production setup on your machine |
| `pnpm run deploy:production v1.2.3` | Ships a release to production |

## Add a rule

Keep fixing the same agent mistake? Make it a rule:

1. Add a file in `checks/src/rules/<rule-name>.ts`. Write the message like this: "`X` is banned. Use `Y` instead."
2. Add a good example and a bad example in `checks/samples/<rule-name>/`.
3. Run `pnpm --filter @repo/checks test` and `pnpm check`.

> [!IMPORTANT]
> Only humans can change the rules. Agents are locked out of `checks/`. If a check blocks an agent, the agent stops and asks you.

## Deploy and operate

<details>
<summary><b>Repo settings</b></summary>

Run this once, as a repo admin:

```sh
.github/apply-repo-settings.sh <owner>/<repo>
```

It sets up merging rules for `main`: squash merges only, required checks, and code owner review.

- On a free personal account, private repos can't use these rules. You need GitHub Pro or a Team organization.
- GitHub won't let you approve your own pull request. If you're the only code owner, you need a second owner or admin rights.

</details>

<details>
<summary><b>Deploys</b></summary>

There are two environments:

- **staging:** deploys every time you merge to `main`.
- **production:** deploys only when you ship a release tag by hand.

Server setup and secrets are in [`docs/adr/0002-compose-deployment.md`](docs/adr/0002-compose-deployment.md).

</details>

<details>
<summary><b>Daily auto-check (optional)</b></summary>

**What it is:** a Claude agent that runs once a day, by itself, in the cloud.

**What it does:**

1. **Runs every Feature map on staging.** A Feature map is a short guide to one part of your app, plus a script that clicks through it. The routine runs each one on your live staging site.
2. **Fixes maps that are out of date.** If the app changed and a map didn't, it updates the map and opens a pull request.
3. **Cleans up stray docs.** It opens a pull request to delete markdown files nobody asked for.
4. **Leaves a note on a GitHub issue saying "I ran today".**

**Why:** if something breaks overnight, you find out the next morning.

**How to set it up (about 10 minutes):**

1. Go to https://claude.ai/code/routines and create a new routine.
2. Paste the contents of `.claude/scheduled-task/prompt.md` as the instructions.
3. Pick this repo, and set it to run daily.
4. Create a cloud environment and paste `.claude/scheduled-task/setup.sh` as its setup script.
5. Click **Run now** once to test it.

The routine runs under your claude.ai account, so its commits show your name.

**How you know it stopped:** if it misses a day, a GitHub workflow fails and Claude Code warns you when you open it.

<details>
<summary>Exact settings</summary>

| Setting | Value |
| --- | --- |
| Name | `<repo> daily maintenance` |
| Trigger | Schedule → **Custom** → `23 2 * * *` (2:23 AM UTC) |
| Model | Default |
| Connectors | Remove all |
| Network access | **Limited**, tick **Allow package managers** |
| Allowed domains | `<staging domain>`, `cdn.playwright.dev`, `playwright.download.prss.microsoft.com` |
| Environment variables | `GITHUB_REPOSITORY=<owner>/<repo>`, `WEB_URL=https://<staging domain>`, `VERIFY_API_URL=https://<staging domain>/api`, `SEED_ADMIN_PASSWORD=<staging admin password>`, `SEED_MEMBER_PASSWORD=<staging member password>` |

</details>

</details>

## Documentation

- [`GLOSSARY.md`](GLOSSARY.md): what the key words mean (**Feature**, **Feature map**, **Shared helper** and more).
- [`docs/adr/`](docs/adr/): why things are built this way. [Rust backend](docs/adr/0001-rust-backend.md) · [Deploys](docs/adr/0002-compose-deployment.md) · [Checks over notes](docs/adr/0003-checks-over-prose.md) · [No comments](docs/adr/0004-comment-ban.md) · [App structure](docs/adr/0005-feature-shapes-and-boundaries.md) · [Testing in the real app](docs/adr/0006-feature-maps-and-typed-drivers.md)
- [`docs/proposals.md`](docs/proposals.md): ideas for later.
