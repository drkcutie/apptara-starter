import { loadCodeMap } from "../boundaries.ts";
import type { Rule } from "../rule.ts";

export const rule: Rule = {
  id: "shared-helper-usage",
  message:
    "Shared helpers used by fewer than two Features are banned. Use the one Feature that needs it instead: move the code into that Feature's folder until a second Feature needs it.",
  run: (project) => {
    const { areaOf, references } = loadCodeMap(project);
    const usersByHelper = new Map<string, Set<string>>();
    for (const file of project.files) {
      const area = areaOf(file);
      const isInsidePurposeFolder = file.split("/").length > 5;
      if (area.kind === "shared" && isInsidePurposeFolder) {
        usersByHelper.set(area.root, new Set());
      }
    }
    for (const { from, to } of references) {
      if (from.kind === "feature" && to?.kind === "shared" && to.app === from.app) {
        usersByHelper.get(to.root)?.add(from.name);
      }
    }
    return [...usersByHelper]
      .filter(([, users]) => users.size < 2)
      .map(([helper, users]) => ({
        location: `${helper}/ is used by ${users.size === 0 ? "no Feature" : `only ${[...users].join(", ")}`}`,
      }));
  },
};
