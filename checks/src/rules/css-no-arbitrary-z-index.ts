import type { Rule } from "../rule.ts";
import { findLines, isStyledFile } from "../text-search.ts";

const numericZIndex = /(z-index\s*:|zIndex\s*:)\s*["']?-?(?!0\b)\d|\bz-\[/;

export const rule: Rule = {
  id: "css-no-arbitrary-z-index",
  message:
    "Arbitrary z-index values (`z-index: 9999`, `zIndex: 50`, `z-[999]`) are banned. Use a named layer variable such as `z-index: var(--z-modal)` instead, defined once in the global stylesheet.",
  run: (project) => findLines(project, isStyledFile, numericZIndex),
};
