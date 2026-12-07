import { lintCodes, lintRule } from "../lint/findings.ts";

export const rule = lintRule({
  id: "ts-no-explicit-any",
  message:
    "`any` is banned. Use a precise type, `unknown` plus a type guard, or a generic instead.",
  claims: lintCodes("eslint", ["@typescript-eslint/no-explicit-any"]),
});
