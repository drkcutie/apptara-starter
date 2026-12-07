import { describeReference, loadCodeMap } from "../boundaries.ts";
import type { Area } from "../boundaries.ts";
import type { Rule } from "../rule.ts";

function appOf(area: Area): string | undefined {
  return area.kind === "package" || area.kind === "crate" || area.kind === "outside"
    ? undefined
    : area.app;
}

export const rule: Rule = {
  id: "app-imports",
  message:
    "Imports from one app into another app, or from a package into an app, are banned. Use a package under packages/ that both sides depend on instead, such as the generated @repo/api-client.",
  run: (project) =>
    loadCodeMap(project)
      .references.filter(({ from, to }) => {
        const targetApp = to === undefined ? undefined : appOf(to);
        return targetApp !== undefined && appOf(from) !== targetApp;
      })
      .map((reference) => ({ location: describeReference(reference) })),
};
