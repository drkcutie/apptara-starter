import { listFeatureMaps, listWebFeatures } from "../feature-maps.ts";
import type { Rule } from "../rule.ts";

export const rule: Rule = {
  id: "feature-map-presence",
  message:
    "Web Features without a Feature map are banned. Use .claude/skills/verify/features/<feature>.md, named after a web Feature folder, instead.",
  run: (project) => {
    const features = listWebFeatures(project);
    const maps = new Set(listFeatureMaps(project));
    const featureMaps = new Set(features.map((feature) => feature.mapPath));
    const missing = features
      .filter((feature) => !maps.has(feature.mapPath))
      .map((feature) => `${feature.root} has no ${feature.mapPath}`);
    const orphaned = [...maps]
      .filter((map) => !featureMaps.has(map))
      .map((map) => `${map} names no web Feature`);
    return [...missing, ...orphaned].map((location) => ({ location }));
  },
};
