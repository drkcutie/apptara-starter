import { lintCodes, lintRule } from "../lint/findings.ts";

export const rule = lintRule({
  id: "ts-no-floating-promise",
  message:
    "Ignored promises (a call without `await`, or `void promise`) are banned. Use `await` or return the promise instead, and handle failures with try/catch and the logger.",
  claims: lintCodes("eslint", ["@typescript-eslint/no-floating-promises"]),
});
