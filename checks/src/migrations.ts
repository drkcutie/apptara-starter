import type { Project } from "./project.ts";

const migrationFile = /^apps\/[^/]+\/migrations\/[^/]+\.sql$/;

export function migrationFiles(project: Project): string[] {
  return project.files.filter((file) => migrationFile.test(file));
}

export function apiFeatureNames(project: Project, migration: string): Set<string> {
  const appSource = `${migration.split("/").slice(0, 2).join("/")}/src/`;
  const featureNames = new Set<string>();
  for (const file of project.files) {
    if (!file.startsWith(appSource)) {
      continue;
    }
    const [folder, nestedFolder, ...rest] = file.slice(appSource.length).split("/");
    if (folder === "features" && nestedFolder !== undefined && rest.length > 0) {
      featureNames.add(nestedFolder);
    } else if (folder !== undefined && folder !== "bin" && nestedFolder !== undefined) {
      featureNames.add(folder);
    }
  }
  return featureNames;
}
