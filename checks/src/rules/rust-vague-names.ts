import { findClippyViolations } from "../clippy.ts";
import { lintCodes } from "../lint/findings.ts";
import type { Rule } from "../rule.ts";

export const rule: Rule = {
  id: "rust-vague-names",
  message:
    "Vague Rust names such as data, temp, result and item are banned. Use a name that says what the value is instead, for example notes instead of data.",
  claims: lintCodes("clippy", ["clippy::disallowed_names"]),
  run: (project) => findClippyViolations(project, ["clippy::disallowed_names"]),
};
