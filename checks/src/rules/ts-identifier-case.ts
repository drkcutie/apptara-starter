import { eslintRule } from "../eslint-rule.ts";
import { tsIdentifierCaseConfig, tsIdentifierCaseMessage } from "../eslint/naming.ts";

export const rule = eslintRule(
  "ts-identifier-case",
  tsIdentifierCaseMessage,
  tsIdentifierCaseConfig,
);
