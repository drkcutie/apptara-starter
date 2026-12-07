import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

export const heartbeatLabel = "agent-heartbeat";
export const outcomes = ["clean", "changed", "blocked"] as const;

export type HeartbeatIssue = { number: number; body: string };

export type GhResult = { ok: true; stdout: string } | { ok: false; error: string };

function repository(): string {
  const fromActions = process.env.GITHUB_REPOSITORY;
  return fromActions === undefined || fromActions === "" ? "{owner}/{repo}" : fromActions;
}

export function gh(method: string, path: string, fields: string[] = []): GhResult {
  const args = ["api", "-X", method, `repos/${repository()}/${path}`];
  for (const field of fields) {
    args.push("-f", field);
  }
  const run = spawnSync("gh", args, { encoding: "utf8", timeout: 30_000 });
  if (run.error !== undefined) {
    return { ok: false, error: run.error.message };
  }
  return run.status === 0
    ? { ok: true, stdout: run.stdout }
    : { ok: false, error: `${run.stderr}${run.stdout}`.trim() };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export type HeartbeatLookup =
  | { kind: "found"; issue: HeartbeatIssue }
  | { kind: "missing" }
  | { kind: "error"; message: string };

export function findHeartbeatIssue(): HeartbeatLookup {
  const listing = gh("GET", `issues?labels=${heartbeatLabel}&state=open&per_page=1`);
  if (!listing.ok) {
    return {
      kind: "error",
      message: `Could not read the heartbeat issue with gh: ${listing.error}`,
    };
  }
  let issues: unknown;
  try {
    issues = JSON.parse(listing.stdout);
  } catch {
    return {
      kind: "error",
      message: "Could not read the heartbeat issue: gh returned output that is not JSON.",
    };
  }
  if (!Array.isArray(issues)) {
    return {
      kind: "error",
      message: "Could not read the heartbeat issue: gh did not return a list of issues.",
    };
  }
  const first: unknown = issues[0];
  if (!isRecord(first) || typeof first.number !== "number") {
    return { kind: "missing" };
  }
  const body = typeof first.body === "string" ? first.body : "";
  return { kind: "found", issue: { number: first.number, body } };
}

export function heartbeatField(body: string, name: string): string | undefined {
  const line = body.split(/\r?\n/).find((entry) => entry.trimStart().startsWith(`${name}:`));
  return line?.slice(line.indexOf(":") + 1).trim();
}

export const staleAfterHours = 36;

export function heartbeatHoursOld(body: string, now: number): number | undefined {
  const lastRun = Date.parse(heartbeatField(body, "last-run") ?? "");
  return Number.isNaN(lastRun) ? undefined : Math.floor((now - lastRun) / 3_600_000);
}

export function countFeatures(root: string): number {
  const featuresFolder = join(root, "apps/web/src/features");
  if (!existsSync(featuresFolder)) {
    return 0;
  }
  return readdirSync(featuresFolder, { withFileTypes: true }).filter(
    (entry) => entry.isDirectory() && existsSync(join(featuresFolder, entry.name, "verify.ts")),
  ).length;
}
