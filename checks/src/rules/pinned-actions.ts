import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Rule } from "../rule.ts";

const workflowFile = /^\.github\/(workflows\/[^/]+|actions\/.+\/action)\.ya?ml$/;
const usesLine = /^\s*(?:-\s+)?uses:\s*["']?([^"'\s#]+)/;
const shaPinned = /@[0-9a-f]{40}$/;
const digestPinned = /^docker:\/\/.+@sha256:[0-9a-f]{64}$/;

function isPinned(reference: string): boolean {
  return reference.startsWith("./") || shaPinned.test(reference) || digestPinned.test(reference);
}

export const rule: Rule = {
  id: "pinned-actions",
  message:
    "GitHub Actions referenced by tag or branch are banned. Use the full commit SHA instead, for example `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1`.",
  run: (project) =>
    project.files
      .filter((file) => workflowFile.test(file))
      .flatMap((file) =>
        readFileSync(join(project.root, file), "utf8")
          .split("\n")
          .flatMap((line, index) => {
            const reference = usesLine.exec(line)?.[1];
            return reference === undefined || isPinned(reference)
              ? []
              : [{ location: `${file}:${String(index + 1)} ${reference}` }];
          }),
      ),
};
