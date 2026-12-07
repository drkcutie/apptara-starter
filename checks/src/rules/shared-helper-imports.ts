import { describeReference, loadCodeMap } from "../boundaries.ts";
import type { Rule } from "../rule.ts";

export const rule: Rule = {
  id: "shared-helper-imports",
  message:
    "Shared helpers importing a Feature are banned. Use a parameter or callback passed in by the Feature instead, so the helper stays free of business rules.",
  run: (project) =>
    loadCodeMap(project)
      .references.filter(({ from, to }) => from.kind === "shared" && to?.kind === "feature")
      .map((reference) => ({ location: describeReference(reference) })),
};
