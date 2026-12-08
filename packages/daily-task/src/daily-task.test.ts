import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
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

function runScript(script: string): ScriptRun {
  const run = spawnSync(process.execPath, [join(sourceFolder, script)], {
    cwd: projectDir,
    encoding: "utf8",
  });
  return { exitCode: run.status, stdout: run.stdout, stderr: run.stderr };
}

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

    const run = runScript("unlisted-markdown-report.ts");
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

    const run = runScript("unlisted-markdown-report.ts");
    expect(run.stderr).toBe("");
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toBe("");
  });
});
