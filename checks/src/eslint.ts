import { existsSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { config } from "@repo/eslint-config";
import { ESLint, type Linter } from "eslint";
import type { Project } from "./project.ts";
import type { Violation } from "./rule.ts";

export type LintMessage = {
  ruleId: string | null;
  messageId: string | undefined;
  message: string;
};

type LintFinding = LintMessage & { location: string };

const lintedFile = /\.(ts|tsx|mts|cts)$/;
const findingsByRoot = new Map<string, Promise<LintFinding[]>>();

function hasTsconfigAbove(root: string, file: string): boolean {
  let folder = dirname(file);
  while (folder !== ".") {
    if (existsSync(join(root, folder, "tsconfig.json"))) {
      return true;
    }
    folder = dirname(folder);
  }
  return existsSync(join(root, "tsconfig.json"));
}

async function lintProject(project: Project): Promise<LintFinding[]> {
  const files = project.files.filter((file) => lintedFile.test(file));
  if (files.length === 0) {
    return [];
  }
  const filesWithoutTsconfig = files
    .filter((file) => !hasTsconfigAbove(project.root, file))
    .map((file) => file.replace(/[[\]()*?{}!+@]/g, "\\$&"));
  const projectService: Linter.ParserOptions = {
    projectService: { allowDefaultProject: filesWithoutTsconfig },
    tsconfigRootDir: project.root,
  };
  const eslint = new ESLint({
    cwd: project.root,
    overrideConfigFile: true,
    baseConfig: config,
    overrideConfig: {
      files: ["**/*.{ts,tsx,mts,cts}"],
      languageOptions: { parserOptions: projectService },
    },
    warnIgnored: false,
  });
  const lintResults = await eslint.lintFiles(files);
  const findings: LintFinding[] = [];
  for (const lintResult of lintResults) {
    const file = relative(project.root, lintResult.filePath);
    for (const lintMessage of lintResult.messages) {
      if (lintMessage.fatal === true) {
        throw new Error(`ESLint could not lint ${file}: ${lintMessage.message}`);
      }
      findings.push({
        ruleId: lintMessage.ruleId,
        messageId: lintMessage.messageId,
        message: lintMessage.message,
        location: `${file}:${lintMessage.line}`,
      });
    }
  }
  return findings;
}

export async function findLintViolations(
  project: Project,
  matches: (lintMessage: LintMessage) => boolean,
): Promise<Violation[]> {
  const cached = findingsByRoot.get(project.root) ?? lintProject(project);
  findingsByRoot.set(project.root, cached);
  const findings = await cached;
  return findings.filter(matches).map(({ location }) => ({ location }));
}
