import { lintCodes, lintRule } from "../lint/findings.ts";

export const rule = lintRule({
  id: "rust-no-unwrap",
  message:
    "`unwrap()` is banned. Use `?` with a typed error, or a `match`/`if let` that handles the `None` or `Err` case, instead.",
  claims: lintCodes("clippy", ["clippy::unwrap_used"]),
});
