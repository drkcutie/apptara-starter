import { readFileSync } from "node:fs";
import { join } from "node:path";
import { findBannedComments } from "../comments.ts";
import type { Rule } from "../rule.ts";

function lineOf(text: string, offset: number): number {
  return text.slice(0, offset).split("\n").length;
}

export const rule: Rule = {
  id: "comments",
  message:
    "Comments are banned. Use clear names, attributes for API descriptions, or a single `// external: <url>` line (`-- external: <url>` in SQL) pointing to an upstream constraint instead, for example `// external: https://github.com/vercel/next.js/issues/58597`.",
  run: (project) =>
    project.files.flatMap((file) => {
      const text = readFileSync(join(project.root, file), "utf8");
      return findBannedComments(file, text).map((comment) => ({
        location: `${file}:${String(lineOf(text, comment.start))}`,
      }));
    }),
};
