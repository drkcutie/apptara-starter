import { lintCodeWithText, lintRule } from "../lint/findings.ts";

export const rule = lintRule({
  id: "rust-no-sleep",
  message:
    "`std::thread::sleep` and `tokio::time::sleep` are banned. Use an awaited signal for the condition you are waiting on (a channel, `tokio::sync::Notify`, or `tokio::time::timeout` around it) instead.",
  claims: lintCodeWithText("clippy", "clippy::disallowed_methods", "::sleep`"),
});
