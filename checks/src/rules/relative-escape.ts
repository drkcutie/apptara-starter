import { describeReference, isTypeScriptSource, loadCodeMap } from "../boundaries.ts";
import type { Area, Reference } from "../boundaries.ts";
import type { Rule } from "../rule.ts";

function enclosingFolder(area: Area): string | undefined {
  return area.kind === "feature" || area.kind === "shared" ? area.root : undefined;
}

function escapes({ file, from, isRelative, path }: Reference): boolean {
  const folder = enclosingFolder(from);
  if (!isTypeScriptSource(file) || !isRelative || folder === undefined || path === undefined) {
    return false;
  }
  return path !== folder && !path.startsWith(`${folder}/`);
}

export const rule: Rule = {
  id: "relative-escape",
  message:
    "Relative imports that leave a Feature or Shared helper folder are banned. Use an alias import instead, such as @/shared/<purpose>/<file> or @repo/<package>.",
  run: (project) =>
    loadCodeMap(project)
      .references.filter(escapes)
      .map((reference) => ({ location: describeReference(reference) })),
};
