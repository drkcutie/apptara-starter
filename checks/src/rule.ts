import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Project } from "./project.ts";

export type Violation = {
  location: string;
};

export type LintTool = "eslint" | "clippy" | "ast-grep" | "dependency-cruiser";

export type LintFinding = {
  tool: LintTool;
  code: string | null;
  text: string;
  location: string;
};

export type Severity = "error" | "notice";

export type Rule = {
  id: string;
  severity?: Severity;
  message: string;
  run: (project: Project) => Violation[] | Promise<Violation[]>;
  claims?: (finding: LintFinding) => boolean;
};

export type RuleFile = {
  path: string;
  rule: Rule | undefined;
};

function isRule(value: unknown): value is Rule {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "message" in value &&
    typeof value.message === "string" &&
    (!("severity" in value) || value.severity === "error" || value.severity === "notice") &&
    "run" in value &&
    typeof value.run === "function" &&
    (!("claims" in value) || typeof value.claims === "function")
  );
}

export async function loadRuleFiles(folder: string): Promise<RuleFile[]> {
  if (!existsSync(folder)) {
    return [];
  }
  const fileNames = readdirSync(folder)
    .filter((fileName) => fileName.endsWith(".ts"))
    .sort();
  return Promise.all(
    fileNames.map(async (fileName) => {
      const path = join(folder, fileName);
      const exports: unknown = await import(pathToFileURL(path).href);
      const exported =
        typeof exports === "object" && exports !== null && "rule" in exports
          ? exports.rule
          : undefined;
      return { path, rule: isRule(exported) ? exported : undefined };
    }),
  );
}
