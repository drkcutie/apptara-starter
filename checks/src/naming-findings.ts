import { relative } from "node:path";
import { ESLint } from "eslint";
import { tsIdentifierCaseConfig } from "./eslint/naming.ts";
import type { Project } from "./project.ts";
import { typeAwareParserOptions } from "./type-aware.ts";

export type NamingFinding = { location: string; text: string };

const typeScriptFile = /\.(ts|tsx|mts|cts)$/;
const findingsByRoot = new Map<string, Promise<NamingFinding[]>>();

async function lintNames(project: Project): Promise<NamingFinding[]> {
  const files = project.files.filter((file) => typeScriptFile.test(file));
  if (files.length === 0) {
    return [];
  }
  const config = tsIdentifierCaseConfig.map((entry) => ({
    ...entry,
    languageOptions: { ...entry.languageOptions, parserOptions: typeAwareParserOptions(project) },
  }));
  const eslint = new ESLint({
    cwd: project.root,
    overrideConfigFile: true,
    overrideConfig: config,
    errorOnUnmatchedPattern: false,
    warnIgnored: false,
  });
  const lintResults = await eslint.lintFiles(files);
  return lintResults.flatMap((lintResult) =>
    lintResult.messages.map((lintMessage) => {
      const location = `${relative(project.root, lintResult.filePath)}:${String(lintMessage.line)}:${String(lintMessage.column)}`;
      if (lintMessage.fatal === true) {
        throw new Error(`ESLint could not parse ${location}: ${lintMessage.message}`);
      }
      return { location, text: lintMessage.message };
    }),
  );
}

export function findNamingFindings(project: Project): Promise<NamingFinding[]> {
  const cached = findingsByRoot.get(project.root);
  if (cached !== undefined) {
    return cached;
  }
  const findings = lintNames(project);
  findingsByRoot.set(project.root, findings);
  return findings;
}
