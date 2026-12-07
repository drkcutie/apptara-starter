import { anyClaim, lintCodes, lintRule } from "../lint/findings.ts";

export const rule = lintRule({
  id: "rust-no-ignored-result",
  message:
    "Ignored results (`let _ = ...`, `.ok();`, an unused `Result`) are banned. Use `?` to propagate the error, or `match` on it and log the failure with `tracing::error!`, instead.",
  claims: anyClaim(
    lintCodes("ast-grep", ["rust-no-let-underscore"]),
    lintCodes("clippy", [
      "unused_must_use",
      "clippy::unused_result_ok",
      "clippy::let_underscore_must_use",
      "clippy::let_underscore_future",
    ]),
  ),
});
