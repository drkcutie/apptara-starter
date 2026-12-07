import { eslintRule } from "../eslint-rule.ts";
import { tsDefaultExportsConfig, tsDefaultExportsMessage } from "../eslint/naming.ts";

export const rule = eslintRule(
  "ts-default-exports",
  tsDefaultExportsMessage,
  tsDefaultExportsConfig,
);
