import { lintCodes, lintRule } from "../lint/findings.ts";

export const rule = lintRule({
  id: "ts-no-non-null-assertion",
  message:
    "Non-null assertions (`value!`) are banned. Use a check that handles the missing case, such as `if (value === undefined)` or `value ?? fallback`, instead.",
  claims: lintCodes("eslint", ["@typescript-eslint/no-non-null-assertion"]),
});
