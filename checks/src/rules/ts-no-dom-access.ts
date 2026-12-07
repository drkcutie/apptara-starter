import { hackyFixMessages } from "@repo/eslint-config";
import { lintCodes, lintRule } from "../lint/findings.ts";

export const rule = lintRule({
  id: "ts-no-dom-access",
  message: hackyFixMessages.domAccess,
  claims: lintCodes("eslint", ["hacky-fixes/no-dom-access"]),
});
