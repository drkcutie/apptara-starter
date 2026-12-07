import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Project } from "../project.ts";
import type { LintFinding } from "../rule.ts";

const repoConfig = fileURLToPath(new URL("../../ast-grep/sgconfig.yml", import.meta.url));
const scannedFile = /\.rs$/;

type AstGrepMatch = {
  file: string;
  ruleId: string;
  message: string;
  range: { start: { line: number; column: number } };
};

function platformPackage(): string {
  const libc = process.platform === "linux" ? (isMusl() ? "-musl" : "-gnu") : "";
  const abi = process.platform === "win32" ? "-msvc" : libc;
  return `@ast-grep/cli-${process.platform}-${process.arch}${abi}`;
}

function isMusl(): boolean {
  const report: unknown = process.report.getReport();
  return !(
    typeof report === "object" &&
    report !== null &&
    "header" in report &&
    typeof report.header === "object" &&
    report.header !== null &&
    "glibcVersionRuntime" in report.header
  );
}

function astGrepBinary(): string {
  const cliPackage = createRequire(import.meta.url).resolve("@ast-grep/cli/package.json");
  const platformManifest = createRequire(cliPackage).resolve(`${platformPackage()}/package.json`);
  const binaryName = process.platform === "win32" ? "ast-grep.exe" : "ast-grep";
  return join(dirname(platformManifest), binaryName);
}

function isMatch(entry: unknown): entry is AstGrepMatch {
  return (
    typeof entry === "object" &&
    entry !== null &&
    "file" in entry &&
    typeof entry.file === "string" &&
    "ruleId" in entry &&
    typeof entry.ruleId === "string" &&
    "message" in entry &&
    typeof entry.message === "string" &&
    "range" in entry &&
    typeof entry.range === "object" &&
    entry.range !== null &&
    "start" in entry.range
  );
}

function isMatchList(value: unknown): value is AstGrepMatch[] {
  return Array.isArray(value) && value.every(isMatch);
}

export function runAstGrep(project: Project): LintFinding[] {
  const files = project.files.filter((file) => scannedFile.test(file));
  if (files.length === 0) {
    return [];
  }
  const run = spawnSync(
    astGrepBinary(),
    ["scan", "--config", repoConfig, "--json=compact", ...files],
    { cwd: project.root, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 },
  );
  if (run.error !== undefined) {
    throw run.error;
  }
  if (run.status !== 0 && run.status !== 1) {
    throw new Error(`ast-grep failed:\n${run.stdout}${run.stderr}`);
  }
  const matches: unknown = JSON.parse(run.stdout === "" ? "[]" : run.stdout);
  if (!isMatchList(matches)) {
    throw new Error(`ast-grep printed unexpected output:\n${run.stdout}${run.stderr}`);
  }
  return matches.map((match) => ({
    tool: "ast-grep",
    code: match.ruleId,
    text: match.message,
    location: `${match.file}:${String(match.range.start.line + 1)}:${String(match.range.start.column + 1)}`,
  }));
}
