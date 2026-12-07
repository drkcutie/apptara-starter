import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

export type AstGrepFinding = {
  file: string;
  line: number;
  message: string;
};

const astGrepBinary = createRequire(import.meta.url).resolve("@ast-grep/cli/ast-grep");
const astGrepConfig = fileURLToPath(new URL("../ast-grep/sgconfig.yml", import.meta.url));

function isFinding(value: unknown): value is {
  file: string;
  message: string;
  range: { start: { line: number } };
} {
  return (
    typeof value === "object" &&
    value !== null &&
    "file" in value &&
    typeof value.file === "string" &&
    "message" in value &&
    typeof value.message === "string" &&
    "range" in value &&
    typeof value.range === "object" &&
    value.range !== null &&
    "start" in value.range &&
    typeof value.range.start === "object" &&
    value.range.start !== null &&
    "line" in value.range.start &&
    typeof value.range.start.line === "number"
  );
}

export function scanWithAstGrep(root: string, ruleId: string, files: string[]): AstGrepFinding[] {
  if (files.length === 0) {
    return [];
  }
  const run = spawnSync(
    process.execPath,
    [
      astGrepBinary,
      "scan",
      `--config=${astGrepConfig}`,
      `--filter=^${ruleId}$`,
      "--json=compact",
      ...files,
    ],
    { cwd: root, encoding: "utf8" },
  );
  if (run.error !== undefined) {
    throw run.error;
  }
  const parsed: unknown = JSON.parse(run.stdout === "" ? "null" : run.stdout);
  if (!Array.isArray(parsed)) {
    throw new Error(`ast-grep failed without reporting findings:\n${run.stdout}${run.stderr}`);
  }
  return parsed.filter(isFinding).map((finding) => ({
    file: finding.file,
    line: finding.range.start.line + 1,
    message: finding.message,
  }));
}
