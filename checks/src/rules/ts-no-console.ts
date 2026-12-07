import { lintCodes, lintRule } from "../lint/findings.ts";

export const rule = lintRule({
  id: "ts-no-console",
  message:
    '`console` is banned. Use `log` from `@repo/logger` instead, for example `log("info", "note saved", { noteId })`.',
  claims: lintCodes("eslint", ["no-console"]),
});
