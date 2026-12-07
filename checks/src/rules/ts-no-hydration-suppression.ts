import { hackyFixMessages } from "@repo/eslint-config";
import { lintCodes, lintRule } from "../lint/findings.ts";

export const rule = lintRule({
  id: "ts-no-hydration-suppression",
  message: hackyFixMessages.hydrationSuppression,
  claims: lintCodes("eslint", ["hacky-fixes/no-hydration-suppression"]),
});
