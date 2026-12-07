import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";

const samplesFolder = fileURLToPath(new URL("../samples/", import.meta.url));
const rulesFolder = fileURLToPath(new URL("../src/rules/", import.meta.url));
const checkEntry = fileURLToPath(new URL("../src/main.ts", import.meta.url));

function foldersIn(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

function runCheck(sampleProject: string): { exitCode: number | null; output: string } {
  const projectRoot = mkdtempSync(join(tmpdir(), "check-sample-"));
  try {
    cpSync(sampleProject, projectRoot, { recursive: true });
    spawnSync("git", ["init", "--quiet"], { cwd: projectRoot });
    const run = spawnSync(process.execPath, [checkEntry], { cwd: projectRoot, encoding: "utf8" });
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

  test("has a passing and a failing sample", () => {
    expect(passingCases).not.toEqual([]);
    expect(failingCases).not.toEqual([]);
  });

  test.each(passingCases)("%s exits zero", (sample) => {
    const run = runCheck(join(ruleSamples, sample));
    expect(run.output).not.toContain("is banned");
    expect(run.exitCode).toBe(0);
  });

  test.each(failingCases)("%s exits non-zero with the rule's message", (sample) => {
    const expectedMessage = readFileSync(join(ruleSamples, "expected-message.txt"), "utf8").trim();
    const run = runCheck(join(ruleSamples, sample));
    expect(run.output).toContain(`${ruleId}: `);
    expect(run.output).toContain(expectedMessage);
    expect(run.exitCode).toBe(1);
  });
});

test("every check rule has a samples folder", () => {
  const ruleIds = readdirSync(rulesFolder).map((fileName) => basename(fileName, ".ts"));
  expect(foldersIn(samplesFolder)).toEqual(expect.arrayContaining(ruleIds));
});
