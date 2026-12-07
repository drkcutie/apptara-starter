import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { migrationFiles } from "../migrations.ts";
import type { Rule, Violation } from "../rule.ts";

const squawkBinary = createRequire(import.meta.url).resolve("squawk-cli/js/bin/squawk");
const postgresVersion = "19.0";
const noTransactionDirective = "-- no-transaction";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function lintMigration(root: string, file: string): Violation[] {
  const sql = readFileSync(join(root, file), "utf8");
  const transactionArgs = sql.startsWith(noTransactionDirective) ? [] : ["--assume-in-transaction"];
  const run = spawnSync(
    process.execPath,
    [squawkBinary, "--pg-version", postgresVersion, "--reporter", "json", ...transactionArgs, file],
    { cwd: root, encoding: "utf8" },
  );
  if (run.error !== undefined) {
    throw run.error;
  }
  const findings: unknown = JSON.parse(run.stdout === "" ? "[]" : run.stdout);
  if (!Array.isArray(findings) || (run.status !== 0 && findings.length === 0)) {
    throw new Error(`squawk failed on ${file}:\n${run.stdout}${run.stderr}`);
  }
  return findings.filter(isRecord).map((finding) => ({
    location: `${file}:${String(finding.line)} (${String(finding.rule_name)})`,
  }));
}

export const rule: Rule = {
  id: "squawk",
  message:
    "Migration operations that squawk flags as unsafe are banned. Use the safe form squawk names instead, for example SET lock_timeout before ALTER TABLE, or CREATE INDEX CONCURRENTLY in a -- no-transaction migration.",
  run: (project) => migrationFiles(project).flatMap((file) => lintMigration(project.root, file)),
};
