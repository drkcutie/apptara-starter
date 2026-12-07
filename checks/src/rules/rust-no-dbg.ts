import { lintCodes, lintRule } from "../lint/findings.ts";

export const rule = lintRule({
  id: "rust-no-dbg",
  message:
    "`dbg!` is banned. Use `tracing::debug!` with structured fields, or a test assertion, instead.",
  claims: lintCodes("clippy", ["clippy::dbg_macro"]),
});
