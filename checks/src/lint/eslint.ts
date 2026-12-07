import { relative } from "node:path";
import { ESLint, type Linter } from "eslint";
import type { Project } from "../project.ts";
import type { LintFinding } from "../rule.ts";

const repoConfig = new URL("../../../eslint.config.ts", import.meta.url);
const lintedFile = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/;

function isConfigArray(value: unknown): value is Linter.Config[] {
  return Array.isArray(value);
}

async function loadRepoConfig(): Promise<Linter.Config[]> {
  const exports: unknown = await import(repoConfig.href);
  const config =
    typeof exports === "object" && exports !== null && "default" in exports
      ? exports.default
      : undefined;
  if (!isConfigArray(config)) {
    throw new Error("eslint.config.ts must default-export a flat config array.");
  }
  return config;
}

export async function runEslint(project: Project): Promise<LintFinding[]> {
  const files = project.files.filter((file) => lintedFile.test(file));
  if (files.length === 0) {
    return [];
  }
  const eslint = new ESLint({
    cwd: project.root,
    overrideConfigFile: true,
    overrideConfig: await loadRepoConfig(),
    errorOnUnmatchedPattern: false,
    warnIgnored: false,
  });
  const lintResults = await eslint.lintFiles(files);
  return lintResults.flatMap((lintResult) =>
    lintResult.messages.map(
      (message): LintFinding => ({
        tool: "eslint",
        code: message.ruleId,
        text: message.message,
        location:
          message.fatal === true
            ? relative(project.root, lintResult.filePath)
            : `${relative(project.root, lintResult.filePath)}:${String(message.line)}:${String(message.column)}`,
      }),
    ),
  );
}
