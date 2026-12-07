# apptara-starter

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
