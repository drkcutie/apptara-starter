import { findLintViolations } from "../eslint.ts";
import type { Rule } from "../rule.ts";

const caseMessageIds = new Set([
  "doesNotMatchFormat",
  "doesNotMatchFormatTrimmed",
  "unexpectedUnderscore",
]);

export const rule: Rule = {
  id: "ts-identifier-case",
  message:
    "UPPER_CASE, snake_case and underscore-prefixed identifiers are banned. Use camelCase instead, or PascalCase for types and React components, for example maxRetries instead of MAX_RETRIES.",
  run: (project) =>
    findLintViolations(
      project,
      (lintMessage) =>
        lintMessage.ruleId === "@typescript-eslint/naming-convention" &&
        caseMessageIds.has(lintMessage.messageId ?? ""),
    ),
};
