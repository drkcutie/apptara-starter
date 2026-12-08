import { missingBooleanPrefixText, tsBooleanPrefixMessage } from "../eslint/naming.ts";
import { lintCodeWithText } from "../lint/findings.ts";
import { findNamingFindings } from "../naming-findings.ts";
import type { Rule } from "../rule.ts";

export const rule: Rule = {
  id: "ts-boolean-prefix",
  message: tsBooleanPrefixMessage,
  claims: lintCodeWithText(
    "eslint",
    "@typescript-eslint/naming-convention",
    missingBooleanPrefixText,
  ),
  run: async (project) =>
    (await findNamingFindings(project))
      .filter(({ text }) => text.includes(missingBooleanPrefixText))
      .map(({ location }) => ({ location })),
};
