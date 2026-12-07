---
name: verify
description: Prove a change works in the running app (Next.js web, Axum API, PostgreSQL) by driving its Features as seeded test users and collecting evidence. Use before committing a behaviour change, when asked to verify, run or screenshot the app, or when a Feature map or driver needs checking against the real app.
---

# Verify

Every web Feature has a Feature map at `features/<feature>.md` (next to this file) and a typed driver at `apps/web/src/features/<feature>/verify.ts`. The driver's actions and Invariants run as commands: `pnpm verify <feature> <command>`. Read the Feature's map before driving it; it says what the user sees and which commands prove it.

A change is verified when every command of each Feature it touches prints `ok`, and its evidence shows the change.

## Launch

The stack runs in Docker Compose: PostgreSQL, a one-shot `migrate` service the API waits for, the API, the dev token issuer `auth-dev`, and the web app. Settings live in `.env.local` at the repo root (gitignored); `pnpm seed`, `pnpm verify` and Compose all read it. Create it once:

```bash
cat > .env.local <<'EOF'
APP_ENV=local
DATABASE_PORT=5432
API_PORT=8080
WEB_PORT=3000
AUTH_DEV_PORT=8081
DATABASE_URL=postgres://apptara:apptara@localhost:5432/apptara
AUTH_DEV_URL=http://localhost:8081
WEB_URL=http://localhost:3000
VERIFY_API_URL=http://localhost:8080
SEED_ADMIN_PASSWORD=local-admin-password
SEED_MEMBER_PASSWORD=local-member-password
AGENT_DB_READONLY_USER=agent_readonly
AGENT_DB_READONLY_PASSWORD=local-readonly-password
EOF
```

Change the ports (and the URLs that carry them) when another stack holds them, and add `COMPOSE_PROJECT_NAME=<name>` to keep stacks apart.

1. `docker compose --env-file .env.local -f compose.yml -f compose.dev.yml up --build --detach --wait`. Ready means the command returns 0: `--wait` holds until PostgreSQL and the web app pass their health checks and `migrate` has finished.
2. `pnpm --filter @repo/verify exec playwright install chromium`, once per machine.
3. `pnpm seed`. It creates admin@test.local and member@test.local with the passwords above, the read-only database role, and saves each role's signed-in session to `playwright/.auth/<role>.json`. Run it again whenever sessions expire. It refuses to run when `APP_ENV=production`.

For hot reload while you edit, `pnpm dev` runs the API stack in the foreground through Compose and the web app with `next dev`. It reads settings from the shell, not `.env.local`: run `set -a; . ./.env.local; set +a`, then export `API_URL=http://localhost:8080` and `AUTH_SIGN_IN_URL=http://localhost:8081/token` (your API and `auth-dev` ports), and stop the detached `web` container or pick another `WEB_PORT`. It runs `pnpm seed` once the API is up. Stopping `pnpm dev` stops the Compose containers too; step 1 brings them back. Verify against the detached Compose stack: it is what CI drives.

## Doctor

`pnpm verify doctor` is read-only. It checks that the web app and API answer, that both saved sessions exist and are unexpired, that Chromium launches, and that every Feature's route opens as its role without bouncing to sign-in. Each failure line names its fix. Run it before the first drive, and again after any drive fails, before trusting the stack.

## Drive

1. Find the Features the change touches: the `apps/web/src/features/<feature>/` folders it edits, and any Feature whose pages call an API route it edits.
2. For each, read `features/<feature>.md`, then run every command its "Driving it" section lists: `pnpm verify <feature> <command>`. A wrong name prints the Feature's commands.
3. Each command opens a fresh browser as the Feature's role, starts on its route, runs the step and checks the API agrees. It prints `ok <feature> <command>` or `FAIL <feature> <command>: <reason>`.

A command that fails is a finding, not an obstacle. Read its evidence, fix the product code or the driver, and run it again. Keep the commands' checks as strict as the map describes.

When a change adds or alters user-visible behaviour, change the driver and the map in the same commit: add an action or Invariant to `verify.ts`, name its command in the map, and move the map's `sync:` line to the current commit. `pnpm check` fails when the two drift. A new Feature gets both from `/add-feature-map`.

## Evidence

Every run, passing or failing, writes to `artifacts/<feature>/<command>/<timestamp>/` (gitignored), printed as `Evidence:`:

- `screenshot.png`: the full page at the end of the step.
- `accessibility.yaml`: the page's accessibility tree at the end.
- `api-state.json`: every API read the step made, with status and body.
- `trace.zip`: the Playwright trace; open it with `pnpm --filter @repo/verify exec playwright show-trace <path>`.
- `failure.txt`: the failure message, on failure only.

Report a verified change with the commands you ran, their `ok` lines, and the evidence folders that show the change. Look at the screenshot or accessibility tree yourself before claiming a visual change.

## Cleanup

- Driver runs leave their data behind with unique titles, so later runs are unaffected. Never delete rows to tidy up.
- Stop the stack and wipe its database with `docker compose --env-file .env.local -f compose.yml -f compose.dev.yml down --volumes --remove-orphans`. Leave it running when you will drive again soon.
- Evidence under `artifacts/` is never committed. Delete old runs whenever you like.

## Helpers

- `pnpm e2e` does all of the above in one go, as CI does: builds and starts the stack, installs Chromium, seeds, runs `doctor` and every command of every Feature, then tears the stack down. Set `E2E_KEEP_STACK=true` to keep it up.
- `pnpm verify add-feature-map <feature> <route> <role>` writes a starter driver and map for a new Feature; `/add-feature-map` walks through finishing them.
- MCP servers in `.mcp.json` (Playwright, Chrome DevTools, PostgreSQL as the read-only role) are for investigating a failure. Record what you learn as a driver command, never as selectors in a map.
- `.env.local` passwords are local only. Driver steps read them through `context.testAccount(role)`.
