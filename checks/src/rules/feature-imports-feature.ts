import { describeReference, loadCodeMap } from "../boundaries.ts";
import type { Rule } from "../rule.ts";

export const rule: Rule = {
  id: "feature-imports-feature",
  message:
    "Importing one Feature from another is banned. Use a Next.js route that composes both Features' index.ts instead, or move the shared code into a Shared helper or its own Feature.",
  run: (project) =>
    loadCodeMap(project)
      .references.filter(
        ({ from, to }) =>
          from.kind === "feature" &&
          to?.kind === "feature" &&
          to.app === from.app &&
          to.name !== from.name,
      )
      .map((reference) => ({ location: describeReference(reference) })),
};
