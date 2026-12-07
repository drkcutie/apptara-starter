import {
  countFeatures,
  findHeartbeatIssue,
  heartbeatField,
  heartbeatLabel,
} from "./heartbeat-issue.ts";

const staleAfterHours = 36;
const setupHint =
  'Check the daily scheduled task at https://claude.ai/code/routines; README.md "Daily scheduled task" lists its setup values.';

function heartbeatProblems(body: string, featureCount: number): string[] {
  const lastRun = Date.parse(heartbeatField(body, "last-run") ?? "");
  if (Number.isNaN(lastRun)) {
    return [
      `The heartbeat issue has no valid \`last-run:\` line, so the daily task never wrote it. ${setupHint}`,
    ];
  }
  const problems: string[] = [];
  const hours = Math.floor((Date.now() - lastRun) / 3_600_000);
  if (hours > staleAfterHours) {
    problems.push(
      `The heartbeat is ${String(hours)} hours old (limit ${String(staleAfterHours)}), so the daily task is off or failing. ${setupHint}`,
    );
  }
  if (
    heartbeatField(body, "outcome") === "blocked" &&
    heartbeatField(body, "previous-outcome") === "blocked"
  ) {
    const reason = heartbeatField(body, "blocked-reason") ?? "no reason given";
    problems.push(
      `The daily task reported blocked twice in a row: ${reason}. Fix the cause, then use Run now on the task.`,
    );
  }
  const driven = Number.parseInt(heartbeatField(body, "features-driven") ?? "", 10);
  const drivenCount = Number.isNaN(driven) ? 0 : driven;
  if (drivenCount < featureCount) {
    problems.push(
      `The daily task drove ${String(drivenCount)} of ${String(featureCount)} Features; read its run transcript and the issues it filed for the Features it skipped.`,
    );
  }
  return problems;
}

function watchdogProblems(): string[] {
  const lookup = findHeartbeatIssue();
  if (lookup.kind === "error") {
    return [lookup.message];
  }
  if (lookup.kind === "missing") {
    return [
      `No open issue labelled ${heartbeatLabel}: the daily scheduled task has never run. ${setupHint}`,
    ];
  }
  return heartbeatProblems(lookup.issue.body, countFeatures(process.cwd()));
}

const problems = watchdogProblems();
if (problems.length > 0) {
  for (const problem of problems) {
    process.stderr.write(`${problem}\n`);
  }
  process.exitCode = 1;
} else {
  process.stdout.write("Heartbeat ok: recent, not blocked twice, every Feature driven.\n");
}
