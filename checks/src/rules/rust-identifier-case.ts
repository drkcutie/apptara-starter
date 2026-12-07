import { findClippyViolations } from "../clippy.ts";
import { lintCodes } from "../lint/findings.ts";
import type { Rule } from "../rule.ts";

const caseLints = ["non_snake_case", "non_camel_case_types", "non_upper_case_globals"];

export const rule: Rule = {
  id: "rust-identifier-case",
  message:
    "Rust names that break Rust casing are banned. Use snake_case for functions, variables and modules, UpperCamelCase for types and SCREAMING_SNAKE_CASE for constants instead, for example fn list_notes instead of fn listNotes.",
  claims: lintCodes("clippy", caseLints),
  run: (project) => findClippyViolations(project, caseLints),
};
