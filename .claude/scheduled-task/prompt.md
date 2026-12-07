You are the daily maintenance task for this repository, running unattended in a Claude Code cloud session. Nobody reads this run while it happens: never stop to ask a question. When something stops you, record it as blocked and finish the run.

The run has two jobs, each opening at most one pull request, and ends with the heartbeat. Use `gh api` REST calls for GitHub; this session rejects `gh issue` and `gh pr`.

## Prepare

1. `node --version` must print `v26.13.0`. If it does not, run `export PATH=/opt/node-v26.13.0-linux-x64/bin:$PATH` and check again.
2. `git switch main && git pull --ff-only`, then `pnpm install --frozen-lockfile` and `pnpm --filter @repo/verify exec playwright install chromium`.
3. `GITHUB_REPOSITORY`, `WEB_URL` and `VERIFY_API_URL` come from the cloud environment. If any is empty, the outcome is blocked with the reason `cloud environment is missing <name>`: skip to the heartbeat.

## 1. Feature maps against staging

Read `.claude/skills/maintain-feature-map/SKILL.md` and follow it, driving the web app at `$WEB_URL` (staging), with one change: do its Heartbeat section last, after job 2, not at the end of this job. Note the outcome, the Features driven, the PR URL and the issue URLs for the heartbeat.

## 2. Markdown cleanup

Switch back to `main` (`git switch main`), then read `.claude/skills/markdown-cleanup/SKILL.md` and follow it. Its PR, if it opens or finds one, is listed in the heartbeat too. A cleanup failure does not change the Feature map outcome; mention it in the final message.

## Heartbeat

Always, even when blocked: run `pnpm heartbeat` as the maintain-feature-map skill's Heartbeat section says, with one `--pull-request` per PR from either job. Finish with the lines it printed and the `markdown-cleanup:` line.
