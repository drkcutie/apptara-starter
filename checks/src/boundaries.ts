import { readFileSync } from "node:fs";
import { join, posix } from "node:path";
import ts from "typescript";
import type { Project } from "./project.ts";

export type Area =
  | { kind: "feature"; app: string; name: string; root: string }
  | { kind: "shared"; app: string; purpose: string; root: string }
  | { kind: "route"; app: string }
  | { kind: "app"; app: string }
  | { kind: "package"; name: string }
  | { kind: "crate"; name: string }
  | { kind: "outside" };

export type Reference = {
  file: string;
  from: Area;
  specifier: string;
  isRelative: boolean;
  path: string | undefined;
  to: Area | undefined;
};

export type CodeMap = {
  rustApps: Set<string>;
  typescriptApps: Set<string>;
  references: Reference[];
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

function readPackageName(root: string, manifest: string): string | undefined {
  const parsed: unknown = JSON.parse(readFileSync(join(root, manifest), "utf8"));
  if (typeof parsed === "object" && parsed !== null && "name" in parsed) {
    return typeof parsed.name === "string" ? parsed.name : undefined;
  }
  return undefined;
}

function appPackageNames(project: Project): Map<string, string> {
  const names = new Map<string, string>();
  for (const file of project.allFiles) {
    const [top, app, name, ...rest] = file.split("/");
    if (top === "apps" && app !== undefined && name === "package.json" && rest.length === 0) {
      const packageName = readPackageName(project.root, file);
      if (packageName !== undefined) {
        names.set(packageName, app);
      }
    }
  }
  return names;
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

function resolveTypeScript(
  file: string,
  specifier: string,
  appNames: Map<string, string>,
): { path: string | undefined; external: Area | undefined } {
  if (specifier.startsWith(".")) {
    return {
      path: posix.normalize(posix.join(posix.dirname(file), specifier)),
      external: undefined,
    };
  }
  const [top, app] = file.split("/");
  if (specifier.startsWith("@/") && top === "apps" && app !== undefined) {
    return { path: `apps/${app}/src/${specifier.slice(2)}`, external: undefined };
  }
  const repoPackage = /^@repo\/([^/]+)/.exec(specifier);
  if (repoPackage?.[1] !== undefined) {
    return { path: undefined, external: { kind: "package", name: repoPackage[1] } };
  }
  const bareName = specifier.startsWith("@")
    ? specifier.split("/").slice(0, 2).join("/")
    : (specifier.split("/")[0] ?? specifier);
  const targetApp = appNames.get(bareName);
  if (targetApp !== undefined) {
    return { path: undefined, external: { kind: "app", app: targetApp } };
  }
  return { path: undefined, external: undefined };
}

function typeScriptReferences(
  project: Project,
  file: string,
  areaOf: (path: string) => Area,
  appNames: Map<string, string>,
): Reference[] {
  const source = readFileSync(join(project.root, file), "utf8");
  const from = areaOf(file);
  return ts.preProcessFile(source, true, true).importedFiles.map(({ fileName: specifier }) => {
    const { path, external } = resolveTypeScript(file, specifier, appNames);
    return {
      file,
      from,
      specifier,
      isRelative: specifier.startsWith("."),
      path,
      to: path === undefined ? external : areaOf(path),
    };
  });
}

function rustModulePath(file: string): string[] {
  const segments = file.split("/").slice(3);
  const fileName = segments.pop() ?? "";
  if (segments.length === 0 && (fileName === "lib.rs" || fileName === "main.rs")) {
    return [];
  }
  const moduleName = fileName.replace(/\.rs$/, "");
  return moduleName === "mod" ? segments : [...segments, moduleName];
}

const rustPath = /\b(crate|super|self)((?:::(?:super|\w+))*)(?:::\{([^}]*)\})?/g;

function rustReferences(
  project: Project,
  file: string,
  areaOf: (path: string) => Area,
): Reference[] {
  const source = readFileSync(join(project.root, file), "utf8");
  const from = areaOf(file);
  const app = file.split("/")[1] ?? "";
  const ownModule = rustModulePath(file);
  const references: Reference[] = [];
  for (const match of source.matchAll(rustPath)) {
    const [specifier, start = "", tail = "", group] = match;
    let resolved = start === "crate" ? [] : start === "super" ? ownModule.slice(0, -1) : ownModule;
    for (const segment of tail.split("::").filter((part) => part !== "")) {
      resolved = segment === "super" ? resolved.slice(0, -1) : [...resolved, segment];
    }
    const groupNames =
      group === undefined
        ? [undefined]
        : group
            .split(",")
            .map((entry) => entry.trim().split("::")[0])
            .filter((name) => name !== "");
    for (const groupName of groupNames) {
      const modulePath = groupName === undefined ? resolved : [...resolved, groupName];
      if (modulePath.length === 0) {
        continue;
      }
      const path = `apps/${app}/src/${modulePath.join("/")}/mod.rs`;
      references.push({
        file,
        from,
        specifier,
        isRelative: start !== "crate",
        path,
        to: areaOf(path),
      });
    }
  }
  return references;
}

export function loadCodeMap(project: Project): CodeMap {
  const rustApps = appsWith(project, "Cargo.toml");
  const typescriptApps = appsWith(project, "package.json");
  for (const app of rustApps) {
    typescriptApps.delete(app);
  }
  const areaOf = createAreaOf(rustApps);
  const appNames = appPackageNames(project);
  const references: Reference[] = [];
  for (const file of project.files) {
    const [top, app] = file.split("/");
    if (top !== "apps" && top !== "packages") {
      continue;
    }
    if (isTypeScriptSource(file)) {
      references.push(...typeScriptReferences(project, file, areaOf, appNames));
    } else if (file.endsWith(".rs") && top === "apps" && app !== undefined && rustApps.has(app)) {
      references.push(...rustReferences(project, file, areaOf));
    }
  }
  return { rustApps, typescriptApps, references, areaOf };
}

export function describeReference(reference: Reference): string {
  return `${reference.file} imports ${reference.specifier}`;
}
