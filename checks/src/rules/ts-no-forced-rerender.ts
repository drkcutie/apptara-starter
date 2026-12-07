import { hackyFixMessages } from "@repo/eslint-config";
import { lintCodes, lintRule } from "../lint/findings.ts";

export const rule = lintRule({
  id: "ts-no-forced-rerender",
  message: hackyFixMessages.forcedRerender,
  claims: lintCodes("eslint", ["hacky-fixes/no-forced-rerender"]),
});
