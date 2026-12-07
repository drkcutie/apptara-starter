import { anyClaim, lintCodes, lintCodeWithText, lintRule } from "../lint/findings.ts";

export const rule = lintRule({
  id: "rust-no-leak",
  message:
    "`std::mem::forget` and `Box::leak` are banned. Use normal ownership instead, keeping long-lived values in application state (`Arc<T>`) or a `std::sync::LazyLock`.",
  claims: anyClaim(
    lintCodes("clippy", ["clippy::mem_forget"]),
    lintCodeWithText("clippy", "clippy::disallowed_methods", "::leak`"),
  ),
});
