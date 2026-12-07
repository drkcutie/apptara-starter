import { findClippyViolations } from "../clippy.ts";
import { lintCodes } from "../lint/findings.ts";
import type { Rule } from "../rule.ts";

export const rule: Rule = {
  id: "rust-module-name-repetitions",
  message:
    "Item names that repeat their module name are banned. Use the plain name instead and let the module path qualify it, for example notes::Service instead of notes::NotesService.",
  claims: lintCodes("clippy", ["clippy::module_name_repetitions"]),
  run: (project) => findClippyViolations(project, ["clippy::module_name_repetitions"]),
};
