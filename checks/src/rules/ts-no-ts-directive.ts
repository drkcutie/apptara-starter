import { lintCodes, lintRule } from "../lint/findings.ts";

export const rule = lintRule({
  id: "ts-no-ts-directive",
  message:
    "`@ts-ignore`, `@ts-expect-error` and `@ts-nocheck` directives are banned. Use code that type-checks instead, narrowing `unknown` with a type guard where needed.",
  claims: lintCodes("eslint", ["@typescript-eslint/ban-ts-comment"]),
});
