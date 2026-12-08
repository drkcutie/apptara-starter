import { loadCodeMap } from "../boundaries.ts";
import { cruiseProject } from "../lint/dependency-cruiser.ts";
import type { Rule } from "../rule.ts";

export const rule: Rule = {
  id: "shared-helper-usage",
  message:
    "Shared helpers used by fewer than two Features are banned. Use the one Feature that needs it instead: move the code into that Feature's folder until a second Feature needs it.",
  run: async (project) => {
    const { areaOf, typescriptApps } = loadCodeMap(project);
    const usersByHelper = new Map<string, Set<string>>();
    for (const file of project.files) {
      const area = areaOf(file);
      const isInsidePurposeFolder = file.split("/").length > 5;
      if (area.kind === "shared" && typescriptApps.has(area.app) && isInsidePurposeFolder) {
        usersByHelper.set(area.root, new Set());
      }
    }
    const modules = (await cruiseProject(project))?.modules ?? [];
    for (const { source, dependencies } of modules) {
      const from = areaOf(source);
      for (const { resolved } of dependencies) {
        const to = areaOf(resolved);
        if (from.kind === "feature" && to.kind === "shared" && to.app === from.app) {
          usersByHelper.get(to.root)?.add(from.name);
        }
      }
    }
    return [...usersByHelper]
      .filter(([, users]) => users.size < 2)
      .map(([helper, users]) => ({
        location: `${helper}/ is used by ${users.size === 0 ? "no Feature" : `only ${[...users].join(", ")}`}`,
      }));
  },
};
