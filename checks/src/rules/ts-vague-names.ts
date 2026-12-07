import { findLintViolations } from "../eslint.ts";
import type { Rule } from "../rule.ts";

export const rule: Rule = {
  id: "ts-vague-names",
  message:
    "Vague names such as data, temp, result and item are banned. Use a name that says what the value is instead, for example notes instead of data.",
  run: (project) =>
    findLintViolations(project, (lintMessage) => lintMessage.ruleId === "id-denylist"),
};
