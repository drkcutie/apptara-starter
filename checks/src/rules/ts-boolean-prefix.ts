import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { eslintRule } from "../eslint-rule.ts";
import { tsBooleanPrefixConfig, tsBooleanPrefixMessage } from "../eslint/naming.ts";
import type { Rule } from "../rule.ts";

const typeScriptFile = /\.(ts|tsx|mts|cts)$/;
const defaultProjectFileLimitOption =
  "maximumDefaultProjectFileMatchCount_THIS_WILL_SLOW_DOWN_LINTING";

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

export const rule: Rule = {
  id: "ts-boolean-prefix",
  message: tsBooleanPrefixMessage,
  run: (project) => {
    const filesWithoutTsconfig = project.files
      .filter((file) => typeScriptFile.test(file) && !hasTsconfigAbove(project.root, file))
      .map((file) => file.replace(/[[\]()*?{}!+@]/g, "\\$&"));
    const typeAwareConfig = tsBooleanPrefixConfig.map((config) => ({
      ...config,
      languageOptions: {
        ...config.languageOptions,
        parserOptions: {
          projectService: {
            allowDefaultProject: filesWithoutTsconfig,
            [defaultProjectFileLimitOption]: Math.max(8, filesWithoutTsconfig.length),
          },
          tsconfigRootDir: project.root,
        },
      },
    }));
    return eslintRule(rule.id, rule.message, typeAwareConfig).run(project);
  },
};
