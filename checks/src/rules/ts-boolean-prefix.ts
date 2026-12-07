import { findLintViolations } from "../eslint.ts";
import type { Rule } from "../rule.ts";

export const rule: Rule = {
  id: "ts-boolean-prefix",
  message:
    "Boolean variables without an is, has, can or should prefix are banned. Use a prefixed name instead, for example isLoading instead of loading.",
  run: (project) =>
    findLintViolations(
      project,
      (lintMessage) =>
        lintMessage.ruleId === "@typescript-eslint/naming-convention" &&
        lintMessage.messageId === "missingAffix",
    ),
};
