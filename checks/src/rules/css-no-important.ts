import type { Rule } from "../rule.ts";
import { findLines, isStyledFile } from "../text-search.ts";

export const rule: Rule = {
  id: "css-no-important",
  message:
    "`!important` is banned. Use a more specific selector or fix the conflicting rule's order instead.",
  run: (project) => findLines(project, isStyledFile, /!\s*important\b/i),
};
