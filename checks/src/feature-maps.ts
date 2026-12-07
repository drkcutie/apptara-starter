import { readFileSync } from "node:fs";
import { join } from "node:path";
import { loadCodeMap } from "./boundaries.ts";
import type { Project } from "./project.ts";

export const featureMapsFolder = ".claude/skills/verify/features";

export const featureMapSections = [
  "Sub-features",
  "How to get to it (user POV)",
  "Driving it",
  "Gotchas",
];

export type WebFeature = {
  name: string;
  root: string;
  mapPath: string;
};

export type FeatureMapDocument = {
  sections: string[];
  sectionBodies: Map<string, string>;
  syncCommit: string | undefined;
  text: string;
};

export function featureMapPath(featureName: string): string {
  return `${featureMapsFolder}/${featureName}.md`;
}

export function listWebFeatures(project: Project): WebFeature[] {
  const { typescriptApps } = loadCodeMap(project);
  const features = new Map<string, WebFeature>();
  for (const file of project.files) {
    const [top, app = "", src, featuresFolder, name, ...insideFeature] = file.split("/");
    if (
      top !== "apps" ||
      !typescriptApps.has(app) ||
      src !== "src" ||
      featuresFolder !== "features" ||
      name === undefined ||
      insideFeature.length === 0
    ) {
      continue;
    }
    const root = `apps/${app}/src/features/${name}`;
    features.set(root, { name, root, mapPath: featureMapPath(name) });
  }
  return [...features.values()];
}

export function listFeatureMaps(project: Project): string[] {
  const mapFile = new RegExp(`^${featureMapsFolder.replaceAll(".", "\\.")}/[^/]+\\.md$`);
  return project.files.filter((file) => mapFile.test(file));
}

export function readFeatureMap(project: Project, mapPath: string): FeatureMapDocument {
  const text = readFileSync(join(project.root, mapPath), "utf8");
  const sections: string[] = [];
  const sectionBodies = new Map<string, string>();
  let currentSection: string | undefined;
  for (const line of text.split("\n")) {
    const heading = /^## (.+?)\s*$/.exec(line)?.[1];
    if (heading !== undefined) {
      currentSection = heading;
      sections.push(heading);
      sectionBodies.set(heading, "");
    } else if (currentSection !== undefined) {
      sectionBodies.set(currentSection, `${sectionBodies.get(currentSection) ?? ""}${line}\n`);
    }
  }
  const syncCommit = /^sync: ([0-9a-f]{7,40})\s*$/m.exec(text)?.[1];
  return { sections, sectionBodies, syncCommit, text };
}
