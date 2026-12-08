import type { Project } from "./project.ts";

export type Area =
  | { kind: "feature"; app: string; name: string; root: string }
  | { kind: "shared"; app: string; purpose: string; root: string }
  | { kind: "route"; app: string }
  | { kind: "app"; app: string }
  | { kind: "package"; name: string }
  | { kind: "crate"; name: string }
  | { kind: "outside" };

export type CodeMap = {
  rustApps: Set<string>;
  typescriptApps: Set<string>;
  areaOf: (path: string) => Area;
};

const typescriptSource = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/;
const rustAppReservedFolders = new Set(["bin", "shared"]);

export function isTypeScriptSource(file: string): boolean {
  return typescriptSource.test(file);
}

function appsWith(project: Project, manifest: string): Set<string> {
  const apps = new Set<string>();
  for (const file of project.allFiles) {
    const [top, app, name, ...rest] = file.split("/");
    if (top === "apps" && app !== undefined && name === manifest && rest.length === 0) {
      apps.add(app);
    }
  }
  return apps;
}

function createAreaOf(rustApps: Set<string>): (path: string) => Area {
  return (path) => {
    const [top, second, third, fourth, fifth] = path.split("/");
    if (top === "packages" && second !== undefined) {
      return { kind: "package", name: second };
    }
    if (top === "crates" && second !== undefined) {
      return { kind: "crate", name: second };
    }
    if (top !== "apps" || second === undefined) {
      return { kind: "outside" };
    }
    const app = second;
    if (third !== "src" || fourth === undefined) {
      return { kind: "app", app };
    }
    const hasChild = fifth !== undefined;
    if (fourth === "shared" && hasChild) {
      return { kind: "shared", app, purpose: fifth, root: `apps/${app}/src/shared/${fifth}` };
    }
    if (rustApps.has(app)) {
      if (hasChild && !rustAppReservedFolders.has(fourth)) {
        return { kind: "feature", app, name: fourth, root: `apps/${app}/src/${fourth}` };
      }
      return { kind: "app", app };
    }
    if (fourth === "features" && hasChild) {
      return { kind: "feature", app, name: fifth, root: `apps/${app}/src/features/${fifth}` };
    }
    if (fourth === "app" && hasChild) {
      return { kind: "route", app };
    }
    return { kind: "app", app };
  };
}

export function loadCodeMap(project: Project): CodeMap {
  const rustApps = appsWith(project, "Cargo.toml");
  const typescriptApps = appsWith(project, "package.json");
  for (const app of rustApps) {
    typescriptApps.delete(app);
  }
  return { rustApps, typescriptApps, areaOf: createAreaOf(rustApps) };
}
