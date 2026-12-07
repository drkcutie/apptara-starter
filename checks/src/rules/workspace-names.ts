import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Rule } from "../rule.ts";

const kebabCase = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const workspaceManifest = /^(apps|packages|crates)\/([^/]+)\/(package\.json|Cargo\.toml)$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readPackageJsonName(text: string): string | undefined {
  const manifest: unknown = JSON.parse(text);
  return isRecord(manifest) && typeof manifest.name === "string" ? manifest.name : undefined;
}

function readCargoPackageName(text: string): string | undefined {
  const packageSection = /^\[package\]\s*$([\s\S]*?)(?=^\[|(?![\s\S]))/m.exec(text)?.[1];
  return packageSection === undefined
    ? undefined
    : /^\s*name\s*=\s*"([^"]*)"/m.exec(packageSection)?.[1];
}

function readName(root: string, manifest: string): string | undefined {
  const text = readFileSync(join(root, manifest), "utf8");
  return manifest.endsWith(".json") ? readPackageJsonName(text) : readCargoPackageName(text);
}

function expectedName(manifest: string): string | undefined {
  if (manifest === "checks/package.json") {
    return "@repo/checks";
  }
  const [, kind, folder] = workspaceManifest.exec(manifest) ?? [];
  if (kind === undefined || folder === undefined) {
    return undefined;
  }
  return kind === "packages" && manifest.endsWith(".json") ? `@repo/${folder}` : folder;
}

function hasValidName(root: string, manifest: string): boolean {
  const name = readName(root, manifest);
  if (manifest === "package.json") {
    return name !== undefined && kebabCase.test(name);
  }
  const expected = expectedName(manifest);
  return name !== undefined && name === expected && kebabCase.test(name.replace(/^@repo\//, ""));
}

export const rule: Rule = {
  id: "workspace-names",
  message:
    "Package, crate and app names that do not match their folder are banned. Use @repo/<folder> for packages/ and checks/, and the kebab-case folder name for apps/ and crates/ instead, for example packages/logger as @repo/logger.",
  run: (project) =>
    project.files
      .filter(
        (file) =>
          file === "package.json" || file === "checks/package.json" || workspaceManifest.test(file),
      )
      .filter((manifest) => !hasValidName(project.root, manifest))
      .map((location) => ({ location })),
};
