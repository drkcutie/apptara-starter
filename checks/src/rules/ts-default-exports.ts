import { findLintViolations } from "../eslint.ts";
import type { Rule } from "../rule.ts";

export const rule: Rule = {
  id: "ts-default-exports",
  message:
    "Default exports are banned. Use a named export instead, for example export function NoteList(); only Next.js files such as page.tsx and *.config.ts may default-export.",
  run: (project) =>
    findLintViolations(project, (lintMessage) => lintMessage.ruleId === "no-restricted-exports"),
};
