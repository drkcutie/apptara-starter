import { lintCodes, lintRule } from "../lint/findings.ts";

export const rule = lintRule({
  id: "ts-no-type-assertion",
  message:
    "Type assertions (`value as T`, `<T>value`) are banned. Use a type guard, `satisfies`, or a schema parse that narrows `unknown` instead.",
  claims: lintCodes("eslint", ["@typescript-eslint/consistent-type-assertions"]),
});
