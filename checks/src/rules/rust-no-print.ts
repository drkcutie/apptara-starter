import { lintCodes, lintRule } from "../lint/findings.ts";

export const rule = lintRule({
  id: "rust-no-print",
  message:
    "`println!`, `eprintln!`, `print!` and `eprint!` are banned. Use `tracing::info!` or `tracing::error!` with structured fields instead.",
  claims: lintCodes("clippy", ["clippy::print_stdout", "clippy::print_stderr"]),
});
