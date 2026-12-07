import { hackyFixMessages } from "@repo/eslint-config";
import { lintCodes, lintRule } from "../lint/findings.ts";

export const rule = lintRule({
  id: "ts-no-page-reload",
  message: hackyFixMessages.pageReload,
  claims: lintCodes("eslint", ["hacky-fixes/no-page-reload"]),
});
