import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Rule } from "../rule.ts";
import { isStyledFile } from "../text-search.ts";

const important = /!\s*important\b/gi;
const reducedMotionQuery = /@media[^{]*prefers-reduced-motion[^{]*\{/g;

function reducedMotionBlocks(text: string): [number, number][] {
  const blocks: [number, number][] = [];
  for (const match of text.matchAll(reducedMotionQuery)) {
    const start = match.index + match[0].length;
    let depth = 1;
    let end = start;
    while (end < text.length && depth > 0) {
      depth += text[end] === "{" ? 1 : text[end] === "}" ? -1 : 0;
      end += 1;
    }
    blocks.push([start, end]);
  }
  return blocks;
}

function lineOf(text: string, offset: number): number {
  return text.slice(0, offset).split("\n").length;
}

export const rule: Rule = {
  id: "css-no-important",
  message:
    "`!important` outside a `@media (prefers-reduced-motion)` block is banned. Use a more specific selector or fix the conflicting rule's order instead.",
  run: (project) =>
    project.files.filter(isStyledFile).flatMap((file) => {
      const text = readFileSync(join(project.root, file), "utf8");
      const allowedBlocks = reducedMotionBlocks(text);
      const lines = new Set<number>();
      for (const match of text.matchAll(important)) {
        const isAllowed = allowedBlocks.some(
          ([start, end]) => match.index >= start && match.index < end,
        );
        if (!isAllowed) {
          lines.add(lineOf(text, match.index));
        }
      }
      return [...lines].map((line) => ({ location: `${file}:${String(line)}` }));
    }),
};
