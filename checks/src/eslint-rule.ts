import { relative } from "node:path";
import { ESLint, type Linter } from "eslint";
import type { Rule } from "./rule.ts";

export const lintedFiles = "**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}";

const lintable = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/;

export function eslintRule(id: string, message: string, config: Linter.Config[]): Rule {
  return {
    id,
    message,
    run: async (project) => {
      const files = project.files.filter((file) => lintable.test(file));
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
      const lintResults = await eslint.lintFiles(files);
      return lintResults.flatMap((lintResult) =>
        lintResult.messages.map((lintMessage) => {
          const location = `${relative(project.root, lintResult.filePath)}:${lintMessage.line}:${lintMessage.column}`;
          if (lintMessage.fatal === true) {
            throw new Error(`ESLint could not parse ${location}: ${lintMessage.message}`);
          }
          return { location };
        }),
      );
    },
  };
}
