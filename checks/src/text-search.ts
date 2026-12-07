import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Project } from "./project.ts";
import type { Violation } from "./rule.ts";

export function findLines(
  project: Project,
  isSearched: (file: string) => boolean,
  pattern: RegExp,
): Violation[] {
  return project.files.filter(isSearched).flatMap((file) =>
    readFileSync(join(project.root, file), "utf8")
      .split("\n")
      .flatMap((line, index) =>
        pattern.test(line) ? [{ location: `${file}:${String(index + 1)}` }] : [],
      ),
  );
}

export const isStyledFile = (file: string): boolean => /\.(css|scss|tsx|jsx)$/.test(file);
