import { isListedMarkdown, isMarkdown } from "../markdown-allowlist.ts";
import type { Rule } from "../rule.ts";

export const rule: Rule = {
  id: "unlisted-markdown",
  severity: "notice",
  message:
    "Unlisted markdown files are banned. Use README.md, GLOSSARY.md, an ADR in docs/adr/ or a Feature map instead, or delete the file before the daily cleanup proposes removing it.",
  run: (project) =>
    project.files
      .filter((file) => isMarkdown(file) && !isListedMarkdown(file))
      .map((location) => ({ location })),
};
