import { featureMapSections, listFeatureMaps, readFeatureMap } from "../feature-maps.ts";
import type { Rule } from "../rule.ts";

export const rule: Rule = {
  id: "feature-map-sections",
  message:
    'Feature maps without exactly the four sections and a sync marker are banned. Use "## Sub-features", "## How to get to it (user POV)", "## Driving it", "## Gotchas" in that order and a "sync: <commit>" line instead.',
  run: (project) =>
    listFeatureMaps(project).flatMap((mapPath) => {
      const featureMap = readFeatureMap(project, mapPath);
      const problems: string[] = [];
      if (featureMap.sections.join("\n") !== featureMapSections.join("\n")) {
        problems.push(`${mapPath} has the sections ${JSON.stringify(featureMap.sections)}`);
      }
      if (featureMap.syncCommit === undefined) {
        problems.push(`${mapPath} has no sync marker`);
      }
      return problems.map((location) => ({ location }));
    }),
};
