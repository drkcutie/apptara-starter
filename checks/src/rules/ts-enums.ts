import { enumMessage } from "@repo/eslint-config";
import { findLintViolations } from "../eslint.ts";
import type { Rule } from "../rule.ts";

export const rule: Rule = {
  id: "ts-enums",
  message: enumMessage,
  run: (project) =>
    findLintViolations(
      project,
      (lintMessage) =>
        lintMessage.ruleId === "no-restricted-syntax" && lintMessage.message === enumMessage,
    ),
};
