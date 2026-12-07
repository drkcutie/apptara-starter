import { rustfmt } from "../formatters.ts";
import type { Rule } from "../rule.ts";

export const rule: Rule = {
  id: "rustfmt",
  message:
    "Unformatted Rust is banned. Use `pnpm format` instead, which rewrites the file with rustfmt.",
  run: (project) =>
    rustfmt
      .findUnformatted(project.root, project.files.filter(rustfmt.formats))
      .map((location) => ({ location })),
};
