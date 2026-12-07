import { describeReference, isTypeScriptSource, loadCodeMap } from "../boundaries.ts";
import type { Reference } from "../boundaries.ts";
import type { Rule } from "../rule.ts";

const packageSubpath = /^@repo\/[^/]+\/.+/;

function isDeep({ file, from, isRelative, path, specifier, to }: Reference): boolean {
  if (!isTypeScriptSource(file)) {
    return false;
  }
  if (packageSubpath.test(specifier)) {
    return true;
  }
  if (to?.kind === "package" && path !== undefined) {
    return from.kind !== "package" || from.name !== to.name;
  }
  if (to?.kind !== "feature" || path === undefined || isRelative) {
    return false;
  }
  const isOwnFeature = from.kind === "feature" && from.name === to.name && from.app === to.app;
  const isPublicEntry = path === to.root || path === `${to.root}/index`;
  return !isOwnFeature && !isPublicEntry;
}

export const rule: Rule = {
  id: "deep-imports",
  message:
    "Deep imports into a Feature or package are banned. Use the public entry instead: @/features/<feature> for a Feature or @repo/<package> for a package.",
  run: (project) =>
    loadCodeMap(project)
      .references.filter(isDeep)
      .map((reference) => ({ location: describeReference(reference) })),
};
