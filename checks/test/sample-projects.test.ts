import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";

const samplesFolder = fileURLToPath(new URL("../samples/", import.meta.url));
const rulesFolder = fileURLToPath(new URL("../src/rules/", import.meta.url));
const checkEntry = fileURLToPath(new URL("../src/main.ts", import.meta.url));
const pullRequestVariables = new Set(["PR_TITLE", "PR_CHANGED_FILES", "GITHUB_ACTIONS"]);

function foldersIn(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

function isStringRecord(value: unknown): value is Record<string, string> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.values(value).every((entry) => typeof entry === "string")
  );
}

function readSampleEnvironment(sampleProject: string): Record<string, string> {
  const environmentFile = `${sampleProject}.env.json`;
  if (!existsSync(environmentFile)) {
    return {};
  }
  const parsed: unknown = JSON.parse(readFileSync(environmentFile, "utf8"));
  if (!isStringRecord(parsed)) {
    throw new Error(`${environmentFile} must be a JSON object of string values.`);
  }
  return parsed;
}

function commitEverything(projectRoot: string, message: string): void {
  const git = (...args: string[]) =>
    spawnSync(
      "git",
      ["-c", "user.name=checks", "-c", "user.email=checks@example.invalid", ...args],
      { cwd: projectRoot },
    );
  git("add", "--all");
  git("commit", "--quiet", "--no-gpg-sign", "--allow-empty", "--message", message);
}

function runCheck(sampleProject: string): { exitCode: number | null; output: string } {
  const projectRoot = mkdtempSync(join(tmpdir(), "check-sample-"));
  const inheritedEnvironment = Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !pullRequestVariables.has(name)),
  );
  try {
    spawnSync("git", ["init", "--quiet"], { cwd: projectRoot });
    for (const commitFolder of [sampleProject, `${sampleProject}.next`]) {
      if (existsSync(commitFolder)) {
        cpSync(commitFolder, projectRoot, { recursive: true });
        commitEverything(projectRoot, basename(commitFolder));
      }
    }
    const run = spawnSync(process.execPath, [checkEntry], {
      cwd: projectRoot,
      encoding: "utf8",
      env: { ...inheritedEnvironment, ...readSampleEnvironment(sampleProject) },
    });
    return { exitCode: run.status, output: `${run.stdout}${run.stderr}` };
  } finally {
    rmSync(projectRoot, { recursive: true, force: true });
  }
}

describe.concurrent.each(foldersIn(samplesFolder))("%s", (ruleId) => {
  const ruleSamples = join(samplesFolder, ruleId);
  const cases = foldersIn(ruleSamples);
  const passingCases = cases.filter((name) => name.endsWith(".pass"));
  const failingCases = cases.filter((name) => name.endsWith(".fail"));
  const noticeCases = cases.filter((name) => name.endsWith(".notice"));
  const readExpectedMessage = () =>
    readFileSync(join(ruleSamples, "expected-message.txt"), "utf8").trim();

  test("has a passing sample and a failing or notice sample", () => {
    expect(passingCases).not.toEqual([]);
    expect([...failingCases, ...noticeCases]).not.toEqual([]);
  });

  test.each(passingCases)("%s exits zero", (sample) => {
    const run = runCheck(join(ruleSamples, sample));
    expect(run.output).not.toContain(" banned.");
    expect(run.exitCode).toBe(0);
  });

  test.each(failingCases)("%s exits non-zero with the rule's message", (sample) => {
    const run = runCheck(join(ruleSamples, sample));
    expect(run.output).toContain(`${ruleId}: `);
    expect(run.output).toContain(readExpectedMessage());
    expect(run.exitCode).toBe(1);
  });

  test.each(noticeCases)("%s exits zero with the rule's message as a notice", (sample) => {
    const run = runCheck(join(ruleSamples, sample));
    expect(run.output).toContain(`notice ${ruleId}: `);
    expect(run.output).toContain(readExpectedMessage());
    expect(run.exitCode).toBe(0);
  });
});

test("every check rule has a samples folder", () => {
  const ruleIds = readdirSync(rulesFolder).map((fileName) => basename(fileName, ".ts"));
  expect(foldersIn(samplesFolder)).toEqual(expect.arrayContaining(ruleIds));
});
