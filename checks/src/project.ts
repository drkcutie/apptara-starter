import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type Project = {
  root: string;
  allFiles: string[];
  files: string[];
};

const sampleProjectsFolder = "checks/samples";
const vendoredListPath = "checks/vendored.json";

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === "string");
}

function isInside(file: string, folder: string): boolean {
  return file === folder || file.startsWith(`${folder.replace(/\/+$/, "")}/`);
}

function listGitVisibleFiles(root: string): string[] {
  const listing = spawnSync(
    "git",
    ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
    { cwd: root, encoding: "utf8" },
  );
  if (listing.status !== 0) {
    throw new Error(`git ls-files failed in ${root}: ${listing.stderr}`);
  }
  return listing.stdout
    .split("\0")
    .filter((file) => file !== "" && existsSync(join(root, file)))
    .sort();
}

export function readVendoredFolders(root: string): string[] {
  const listFile = join(root, vendoredListPath);
  if (!existsSync(listFile)) {
    return [];
  }
  const parsed: unknown = JSON.parse(readFileSync(listFile, "utf8"));
  if (!isStringArray(parsed)) {
    throw new Error(`${vendoredListPath} must be a JSON array of folder paths.`);
  }
  return parsed;
}

export function loadProject(root: string): Project {
  const allFiles = listGitVisibleFiles(root).filter(
    (file) => !isInside(file, sampleProjectsFolder),
  );
  const vendoredFolders = readVendoredFolders(root);
  const files = allFiles.filter(
    (file) => !vendoredFolders.some((folder) => isInside(file, folder)),
  );
  return { root, allFiles, files };
}
