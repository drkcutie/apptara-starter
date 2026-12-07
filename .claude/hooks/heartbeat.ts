import { spawnSync } from "node:child_process";
import { projectRoot, readHookInput, stringField } from "./hook-input.ts";

const heartbeatLabel = "agent-heartbeat";
const staleAfterHours = 36;
const isoTimestamp = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})/g;
const setupHint =
  "Tell the user so they can check the scheduled task at https://claude.ai/code/routines.";

function newestHeartbeat(issues: unknown): number | undefined {
  if (!Array.isArray(issues)) {
    return undefined;
  }
  const times = issues
    .flatMap((issue) => (stringField(issue, "body") ?? "").match(isoTimestamp) ?? [])
    .map((timestamp) => Date.parse(timestamp))
    .filter((time) => !Number.isNaN(time));
  return times.length === 0 ? undefined : Math.max(...times);
}

function heartbeatNotice(root: string): string | undefined {
  const listing = spawnSync(
    "gh",
    [
      "issue",
      "list",
      "--label",
      heartbeatLabel,
      "--state",
      "all",
      "--limit",
      "1",
      "--json",
      "body",
    ],
    { cwd: root, encoding: "utf8", timeout: 10_000 },
  );
  if (listing.error !== undefined || listing.status !== 0) {
    return `Heartbeat check skipped: could not reach GitHub with gh, so the daily scheduled task was not checked.`;
  }
  let issues: unknown;
  try {
    issues = JSON.parse(listing.stdout);
  } catch {
    return `Heartbeat check skipped: gh returned output that is not JSON.`;
  }
  const newest = newestHeartbeat(issues);
  if (newest === undefined) {
    return `No heartbeat from the daily scheduled task: no issue labelled ${heartbeatLabel} with a timestamp exists. ${setupHint}`;
  }
  const hours = Math.floor((Date.now() - newest) / 3_600_000);
  return hours > staleAfterHours
    ? `The daily scheduled task last reported ${String(hours)} hours ago (limit ${String(staleAfterHours)}), so it may be off or failing. ${setupHint}`
    : undefined;
}

const notice = heartbeatNotice(projectRoot(readHookInput()));
if (notice !== undefined) {
  process.stdout.write(`${notice}\n`);
}
