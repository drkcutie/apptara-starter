import { lintCodes, lintRule } from "../lint/findings.ts";

export const rule = lintRule({
  id: "rust-no-allow-attribute",
  message:
    "`#[allow]` and `#[expect]` lint attributes are banned. Use code that satisfies the lint instead; lint levels change only in the workspace Cargo.toml with review.",
  claims: lintCodes("ast-grep", ["rust-no-allow-attribute"]),
});
