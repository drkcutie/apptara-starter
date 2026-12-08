import { missingBooleanPrefixText, tsIdentifierCaseMessage } from "../eslint/naming.ts";
import { findNamingFindings } from "../naming-findings.ts";
import type { Rule } from "../rule.ts";

const namingConvention = "@typescript-eslint/naming-convention";

export const rule: Rule = {
  id: "ts-identifier-case",
  message: tsIdentifierCaseMessage,
  claims: (finding) =>
    finding.tool === "eslint" &&
    finding.code === namingConvention &&
    !finding.text.includes(missingBooleanPrefixText),
  run: async (project) =>
    (await findNamingFindings(project))
      .filter(({ text }) => !text.includes(missingBooleanPrefixText))
      .map(({ location }) => ({ location })),
};
