import { relative } from "node:path";
import { ESLint, type Linter } from "eslint";
import tseslint from "typescript-eslint";
import type { Project } from "../project.ts";
import type { LintFinding } from "../rule.ts";
import { filesWithoutTsconfig, typeAwareParserOptions } from "../type-aware.ts";

const repoConfig = new URL("../../../eslint.config.ts", import.meta.url);
const lintedFile = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/;
const outsideTsconfig = /was not found by the project service/;

const withoutTypeInformation: Linter.Config[] = [
  { languageOptions: { parserOptions: { projectService: false, project: null } } },
  { rules: tseslint.configs.disableTypeChecked.rules ?? {} },
];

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

async function lint(
  project: Project,
  config: Linter.Config[],
  files: string[],
): Promise<ESLint.LintResult[]> {
  if (files.length === 0) {
    return [];
  }
  const eslint = new ESLint({
    cwd: project.root,
    overrideConfigFile: true,
    overrideConfig: config,
    errorOnUnmatchedPattern: false,
    warnIgnored: false,
  });
  return eslint.lintFiles(files);
}

function isOutsideTsconfig(lintResult: ESLint.LintResult): boolean {
  return lintResult.messages.some(
    (message) => message.fatal === true && outsideTsconfig.test(message.message),
  );
}

export async function runEslint(project: Project): Promise<LintFinding[]> {
  const files = project.files.filter((file) => lintedFile.test(file));
  if (files.length === 0) {
    return [];
  }
  const config = [
    ...(await loadRepoConfig()),
    { languageOptions: { parserOptions: typeAwareParserOptions(project) } },
  ];
  const outsideTsconfigs = new Set(filesWithoutTsconfig(project));
  const typedResults = await lint(
    project,
    config,
    files.filter((file) => !outsideTsconfigs.has(file)),
  );
  const untypedFiles = [
    ...outsideTsconfigs,
    ...typedResults.filter(isOutsideTsconfig).map((lintResult) => lintResult.filePath),
  ];
  const untypedResults = await lint(project, [...config, ...withoutTypeInformation], untypedFiles);
  const lintResults = [
    ...typedResults.filter((lintResult) => !isOutsideTsconfig(lintResult)),
    ...untypedResults,
  ];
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
