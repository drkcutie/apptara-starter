import { parseArgs } from "node:util";
import {
  countFeatures,
  findHeartbeatIssue,
  gh,
  heartbeatField,
  heartbeatLabel,
  outcomes,
} from "./heartbeat-issue.ts";

const usage =
  "Usage: pnpm heartbeat --outcome <clean|changed|blocked> --features-driven <n> [--pull-request <url>]... [--issue <url>]... [--blocked-reason <one line>]";

type HeartbeatRun = {
  outcome: string;
  featuresDriven: number;
  pullRequests: string[];
  issues: string[];
  blockedReason: string;
};

function readRun(): HeartbeatRun | string {
  const { values } = parseArgs({
    options: {
      outcome: { type: "string" },
      "features-driven": { type: "string" },
      "pull-request": { type: "string", multiple: true },
      issue: { type: "string", multiple: true },
      "blocked-reason": { type: "string" },
    },
  });
  const outcome = values.outcome ?? "";
  if (!outcomes.some((known) => known === outcome)) {
    return `--outcome must be clean, changed or blocked, got "${outcome}". ${usage}`;
  }
  const featuresDriven = Number.parseInt(values["features-driven"] ?? "", 10);
  if (Number.isNaN(featuresDriven) || featuresDriven < 0) {
    return `--features-driven must be the number of Features whose commands all ran. ${usage}`;
  }
  const blockedReason = (values["blocked-reason"] ?? "").replace(/\s+/g, " ").trim();
  if (outcome === "blocked" && blockedReason === "") {
    return `A blocked outcome needs --blocked-reason with one line saying what stopped the run. ${usage}`;
  }
  return {
    outcome,
    featuresDriven,
    pullRequests: values["pull-request"] ?? [],
    issues: values.issue ?? [],
    blockedReason: blockedReason === "" ? "none" : blockedReason,
  };
}

function listOrNone(values: string[]): string {
  return values.length === 0 ? "none" : values.join(" ");
}

function createHeartbeatIssue(): number | string {
  gh("POST", "labels", [
    `name=${heartbeatLabel}`,
    "color=0e8a16",
    "description=Daily scheduled task heartbeat",
  ]);
  const created = gh("POST", "issues", [
    "title=Daily scheduled task heartbeat",
    `labels[]=${heartbeatLabel}`,
    "body=",
  ]);
  if (!created.ok) {
    return `Could not create the heartbeat issue with gh: ${created.error}`;
  }
  const match = /"number"\s*:\s*(\d+)/.exec(created.stdout);
  return match?.[1] === undefined
    ? "Could not read the new heartbeat issue's number from gh."
    : Number.parseInt(match[1], 10);
}

function writeHeartbeat(run: HeartbeatRun): string {
  const lookup = findHeartbeatIssue();
  if (lookup.kind === "error") {
    throw new Error(lookup.message);
  }
  const issueNumber = lookup.kind === "found" ? lookup.issue.number : createHeartbeatIssue();
  if (typeof issueNumber === "string") {
    throw new Error(issueNumber);
  }
  const previousOutcome =
    lookup.kind === "found" ? (heartbeatField(lookup.issue.body, "outcome") ?? "none") : "none";
  const body = [
    `last-run: ${new Date().toISOString().replace(/\.\d+Z$/, "Z")}`,
    `outcome: ${run.outcome}`,
    `previous-outcome: ${previousOutcome === "" ? "none" : previousOutcome}`,
    `features-driven: ${String(run.featuresDriven)}`,
    `features-total: ${String(countFeatures(process.cwd()))}`,
    `pull-request: ${listOrNone(run.pullRequests)}`,
    `issues: ${listOrNone(run.issues)}`,
    `blocked-reason: ${run.blockedReason}`,
  ].join("\n");
  const edited = gh("PATCH", `issues/${String(issueNumber)}`, [`body=${body}`]);
  if (!edited.ok) {
    throw new Error(`Could not edit the heartbeat issue with gh: ${edited.error}`);
  }
  return body;
}

const run = readRun();
if (typeof run === "string") {
  process.stderr.write(`${run}\n`);
  process.exitCode = 1;
} else {
  try {
    process.stdout.write(`${writeHeartbeat(run)}\n`);
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  }
}
