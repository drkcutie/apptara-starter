import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, test } from "vitest";

const sourceFolder = fileURLToPath(new URL("./", import.meta.url));

type ScriptRun = { exitCode: number | null; stdout: string; stderr: string };

let projectDir = "";

beforeEach(() => {
  projectDir = mkdtempSync(join(tmpdir(), "daily-task-"));
});

afterEach(() => {
  rmSync(projectDir, { recursive: true, force: true });
});

function writeProjectFile(relativePath: string, content: string): void {
  const target = join(projectDir, relativePath);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
}

function addFeatures(...names: string[]): void {
  for (const name of names) {
    writeProjectFile(`apps/web/src/features/${name}/verify.ts`, "export {};\n");
  }
}

const ghLog = (): string => join(projectDir, "gh-calls.log");

function ghCalls(): string[] {
  try {
    return readFileSync(ghLog(), "utf8").trim().split("\n");
  } catch {
    return [];
  }
}

const fakeGh = `#!/bin/sh
printf '%s\\n' "$*" >> "$FAKE_GH_LOG"
case "$*" in
  *"issues?labels=agent-heartbeat"*) printf '%s' "$FAKE_ISSUES" ;;
  *"-X POST repos/acme/app/labels"*) exit "\${FAKE_LABEL_EXIT:-0}" ;;
  *"-X POST repos/acme/app/issues"*) printf '%s' '{"number":41}' ;;
  *"-X PATCH"*) printf '%s' '{}' ;;
  *) exit 1 ;;
esac
`;

function runScript(script: string, args: string[], env: Record<string, string> = {}): ScriptRun {
  const binFolder = join(projectDir, "bin");
  mkdirSync(binFolder, { recursive: true });
  writeFileSync(join(binFolder, "gh"), fakeGh, { mode: 0o755 });
  const run = spawnSync(process.execPath, [join(sourceFolder, script), ...args], {
    cwd: projectDir,
    encoding: "utf8",
    env: {
      PATH: `${binFolder}:${process.env.PATH ?? ""}`,
      GITHUB_REPOSITORY: "acme/app",
      FAKE_GH_LOG: ghLog(),
      FAKE_ISSUES: "[]",
      ...env,
    },
  });
  return { exitCode: run.status, stdout: run.stdout, stderr: run.stderr };
}

const hoursAgo = (hours: number): string =>
  new Date(Date.now() - hours * 3_600_000).toISOString().replace(/\.\d+Z$/, "Z");

type Heartbeat = {
  lastRun?: string;
  outcome?: string;
  previousOutcome?: string;
  featuresDriven?: number;
  featuresTotal?: number;
  blockedReason?: string;
};

function heartbeatBody(heartbeat: Heartbeat): string {
  return [
    `last-run: ${heartbeat.lastRun ?? hoursAgo(2)}`,
    `outcome: ${heartbeat.outcome ?? "clean"}`,
    `previous-outcome: ${heartbeat.previousOutcome ?? "clean"}`,
    `features-driven: ${String(heartbeat.featuresDriven ?? 2)}`,
    `features-total: ${String(heartbeat.featuresTotal ?? 2)}`,
    "pull-request: none",
    "issues: none",
    `blocked-reason: ${heartbeat.blockedReason ?? "none"}`,
  ].join("\n");
}

function heartbeatIssues(heartbeat: Heartbeat): string {
  return JSON.stringify([{ number: 41, body: heartbeatBody(heartbeat) }]);
}

function watchdog(issues: string): ScriptRun {
  return runScript("watchdog.ts", [], { FAKE_ISSUES: issues });
}

describe("watchdog", () => {
  beforeEach(() => {
    addFeatures("accounts", "notes");
  });

  test("passes when the heartbeat is recent, not blocked twice and drove every Feature", () => {
    const run = watchdog(heartbeatIssues({}));
    expect(run.stderr).toBe("");
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("Heartbeat ok");
  });

  test("fails when the heartbeat is older than 36 hours", () => {
    const run = watchdog(heartbeatIssues({ lastRun: hoursAgo(37) }));
    expect(run.exitCode).toBe(1);
    expect(run.stderr).toContain("The heartbeat is 37 hours old (limit 36)");
  });

  test("fails when the task reported blocked twice in a row", () => {
    const run = watchdog(
      heartbeatIssues({
        outcome: "blocked",
        previousOutcome: "blocked",
        blockedReason: "staging unreachable",
      }),
    );
    expect(run.exitCode).toBe(1);
    expect(run.stderr).toContain("blocked twice in a row: staging unreachable");
  });

  test("passes when only the latest run was blocked", () => {
    const run = watchdog(heartbeatIssues({ outcome: "blocked", previousOutcome: "clean" }));
    expect(run.exitCode).toBe(0);
  });

  test("fails when the task drove fewer Features than exist", () => {
    const run = watchdog(heartbeatIssues({ featuresDriven: 1, featuresTotal: 1 }));
    expect(run.exitCode).toBe(1);
    expect(run.stderr).toContain("drove 1 of 2 Features");
  });

  test("reports every failing condition at once", () => {
    const run = watchdog(
      heartbeatIssues({
        lastRun: hoursAgo(50),
        outcome: "blocked",
        previousOutcome: "blocked",
        featuresDriven: 0,
      }),
    );
    expect(run.exitCode).toBe(1);
    expect(run.stderr).toContain("50 hours old");
    expect(run.stderr).toContain("blocked twice in a row");
    expect(run.stderr).toContain("drove 0 of 2 Features");
  });

  test("fails when no heartbeat issue exists", () => {
    const run = watchdog("[]");
    expect(run.exitCode).toBe(1);
    expect(run.stderr).toContain("No open issue labelled agent-heartbeat");
  });

  test("fails when the heartbeat body cannot be read", () => {
    const run = watchdog(JSON.stringify([{ number: 41, body: "" }]));
    expect(run.exitCode).toBe(1);
    expect(run.stderr).toContain("has no valid `last-run:` line");
  });

  test("fails when GitHub returns something other than JSON", () => {
    const run = watchdog("not json");
    expect(run.exitCode).toBe(1);
    expect(run.stderr).toContain("Could not read the heartbeat issue");
  });
});

describe("heartbeat writer", () => {
  beforeEach(() => {
    addFeatures("accounts", "notes");
  });

  function patchedBody(): string {
    const log = readFileSync(ghLog(), "utf8");
    const start = log.indexOf("-X PATCH");
    return start === -1 ? "" : log.slice(log.indexOf("body=", start) + "body=".length);
  }

  test("replaces the issue body, carrying the outcome over as previous-outcome", () => {
    const run = runScript(
      "heartbeat.ts",
      [
        "--outcome",
        "changed",
        "--features-driven",
        "2",
        "--pull-request",
        "https://github.com/acme/app/pull/9",
        "--pull-request",
        "https://github.com/acme/app/pull/10",
      ],
      { FAKE_ISSUES: heartbeatIssues({ outcome: "blocked" }) },
    );
    expect(run.stderr).toBe("");
    expect(run.exitCode).toBe(0);
    expect(ghCalls()).toContainEqual(expect.stringContaining("-X PATCH repos/acme/app/issues/41"));
    const body = patchedBody();
    expect(body).toMatch(/^last-run: \d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/m);
    expect(body).toContain("outcome: changed\nprevious-outcome: blocked\n");
    expect(body).toContain("features-driven: 2\nfeatures-total: 2\n");
    expect(body).toContain(
      "pull-request: https://github.com/acme/app/pull/9 https://github.com/acme/app/pull/10\n",
    );
    expect(body).toContain("issues: none\nblocked-reason: none");
    expect(run.stdout).toContain("outcome: changed");
  });

  test("never comments, so the update sends no notifications", () => {
    runScript("heartbeat.ts", ["--outcome", "clean", "--features-driven", "2"], {
      FAKE_ISSUES: heartbeatIssues({}),
    });
    expect(ghCalls().length).toBeGreaterThan(0);
    expect(ghCalls().filter((call) => call.includes("comments"))).toEqual([]);
  });

  test("creates the label and the issue when no heartbeat exists yet", () => {
    const run = runScript("heartbeat.ts", ["--outcome", "clean", "--features-driven", "2"], {
      FAKE_LABEL_EXIT: "1",
    });
    expect(run.stderr).toBe("");
    expect(run.exitCode).toBe(0);
    const calls = ghCalls();
    expect(calls).toContainEqual(expect.stringContaining("-X POST repos/acme/app/labels"));
    expect(calls).toContainEqual(expect.stringContaining("-X POST repos/acme/app/issues"));
    expect(calls).toContainEqual(expect.stringContaining("-X PATCH repos/acme/app/issues/41"));
    expect(patchedBody()).toContain("previous-outcome: none");
  });

  test("refuses a blocked outcome without a reason", () => {
    const run = runScript("heartbeat.ts", ["--outcome", "blocked", "--features-driven", "0"]);
    expect(run.exitCode).toBe(1);
    expect(run.stderr).toContain("--blocked-reason");
    expect(ghCalls()).toEqual([]);
  });

  test("refuses an unknown outcome", () => {
    const run = runScript("heartbeat.ts", ["--outcome", "ok", "--features-driven", "2"]);
    expect(run.exitCode).toBe(1);
    expect(run.stderr).toContain("clean, changed or blocked");
  });
});

describe("unlisted markdown report", () => {
  function git(...args: string[]): void {
    const run = spawnSync("git", args, { cwd: projectDir, encoding: "utf8" });
    expect(run.status, run.stderr).toBe(0);
  }

  beforeEach(() => {
    git("init", "-q");
    git("config", "user.email", "jane@example.com");
    git("config", "user.name", "Jane Doe");
    git("config", "commit.gpgsign", "false");
  });

  test("lists each unlisted markdown file with the commit and author that added it", () => {
    writeProjectFile("README.md", "# App\n");
    writeProjectFile("notes/plan.md", "# Plan\n");
    git("add", ".");
    git("commit", "-q", "-m", "docs: add plan");
    writeProjectFile("scratch.md", "draft\n");

    const run = runScript("unlisted-markdown-report.ts", []);
    expect(run.stderr).toBe("");
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("| File | Added in | Author |");
    expect(run.stdout).toMatch(
      /^\| `notes\/plan\.md` \| [0-9a-f]{7,} docs: add plan \(\d{4}-\d{2}-\d{2}\) \| Jane Doe \|$/m,
    );
    expect(run.stdout).toContain("| `scratch.md` | not committed | unknown |");
    expect(run.stdout).not.toContain("README.md");
  });

  test("prints nothing when every markdown file is listed", () => {
    writeProjectFile("README.md", "# App\n");
    git("add", ".");
    git("commit", "-q", "-m", "docs: readme");

    const run = runScript("unlisted-markdown-report.ts", []);
    expect(run.stderr).toBe("");
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toBe("");
  });
});
