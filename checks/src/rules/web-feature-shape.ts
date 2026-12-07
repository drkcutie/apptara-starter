import { loadCodeMap } from "../boundaries.ts";
import type { Rule } from "../rule.ts";

const componentFile = /^[^/]+\.(tsx|ts)$/;
const apiFile =
  /^(list|get|create|update|delete|read|search|send)-[a-z0-9]+(-[a-z0-9]+)*(\.test)?\.ts$/;
const entryFiles = new Set(["index.ts", "verify.ts"]);
const requiredParts = ["index.ts", "components/", "api/", "verify.ts"];

function partOf(insideFeature: string[]): string | undefined {
  const [first, second, ...deeper] = insideFeature;
  if (first === undefined || deeper.length > 0) {
    return undefined;
  }
  if (second === undefined) {
    return entryFiles.has(first) ? first : undefined;
  }
  if (first === "components" && componentFile.test(second)) {
    return "components/";
  }
  if (first === "api" && apiFile.test(second)) {
    return "api/";
  }
  return undefined;
}

export const rule: Rule = {
  id: "web-feature-shape",
  message:
    "Files outside the web Feature shape are banned. Use features/<feature>/ with exactly index.ts, components/<component>.tsx, api/<verb>-<thing>.ts and verify.ts instead, nested no deeper than one folder.",
  run: (project) => {
    const { typescriptApps } = loadCodeMap(project);
    const locations: string[] = [];
    const partsByFeature = new Map<string, Set<string>>();
    for (const file of project.files) {
      const [top, app = "", src, features, feature, ...insideFeature] = file.split("/");
      if (top !== "apps" || !typescriptApps.has(app) || src !== "src" || features !== "features") {
        continue;
      }
      if (feature === undefined || insideFeature.length === 0) {
        locations.push(file);
        continue;
      }
      const featureRoot = `apps/${app}/src/features/${feature}`;
      const parts = partsByFeature.get(featureRoot) ?? new Set<string>();
      partsByFeature.set(featureRoot, parts);
      const part = partOf(insideFeature);
      if (part === undefined) {
        locations.push(file);
      } else {
        parts.add(part);
      }
    }
    for (const [featureRoot, parts] of partsByFeature) {
      for (const required of requiredParts.filter((part) => !parts.has(part))) {
        locations.push(`${featureRoot}/${required} is missing`);
      }
    }
    return locations.map((location) => ({ location }));
  },
};
