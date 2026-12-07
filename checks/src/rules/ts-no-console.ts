import { lintCodes, lintRule } from "../lint/findings.ts";

export const rule = lintRule({
  id: "ts-no-console",
  message:
    '`console` is banned. Use the logger from `@repo/logger` instead, for example `logger.info("note saved", { noteId })`.',
  claims: lintCodes("eslint", ["no-console"]),
});
