import { lintCodes, lintRule } from "../lint/findings.ts";

export const rule = lintRule({
  id: "rust-no-ignored-test",
  message:
    "`#[ignore]` tests are banned. Use a passing test instead, or delete the test and open an issue for the missing behaviour.",
  claims: lintCodes("ast-grep", ["rust-no-ignored-test"]),
});
