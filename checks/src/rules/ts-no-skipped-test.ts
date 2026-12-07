import { lintCodes, lintRule } from "../lint/findings.ts";

export const rule = lintRule({
  id: "ts-no-skipped-test",
  message:
    "Skipped tests (`.skip`, `.todo`, `.fixme`, `xit`) are banned. Use a passing test instead, or delete the test and open an issue for the missing behaviour.",
  claims: lintCodes("eslint", [
    "vitest/no-disabled-tests",
    "vitest/warn-todo",
    "playwright/no-skipped-test",
  ]),
});
