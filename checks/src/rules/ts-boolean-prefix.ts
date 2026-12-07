import { eslintRule } from "../eslint-rule.ts";
import { tsBooleanPrefixConfig, tsBooleanPrefixMessage } from "../eslint/naming.ts";
import type { Rule } from "../rule.ts";
import { typeAwareParserOptions } from "../type-aware.ts";

export const rule: Rule = {
  id: "ts-boolean-prefix",
  message: tsBooleanPrefixMessage,
  claims: (finding) =>
    finding.tool === "eslint" && finding.code === "@typescript-eslint/naming-convention",
  run: (project) => {
    const typeAwareConfig = tsBooleanPrefixConfig.map((config) => ({
      ...config,
      languageOptions: {
        ...config.languageOptions,
        parserOptions: typeAwareParserOptions(project),
      },
    }));
    return eslintRule(rule.id, rule.message, typeAwareConfig).run(project);
  },
};
