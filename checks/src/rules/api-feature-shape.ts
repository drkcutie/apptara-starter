import { readFileSync } from "node:fs";
import { join } from "node:path";
import { loadCodeMap } from "../boundaries.ts";
import type { Rule } from "../rule.ts";

const requiredFiles = ["mod.rs", "routes/mod.rs", "service.rs", "repo.rs", "model.rs", "error.rs"];
const endpointFiles = ["list.rs", "get.rs", "create.rs", "update.rs", "delete.rs"].map(
  (file) => `routes/${file}`,
);
const allowedFiles = new Set([...requiredFiles, ...endpointFiles]);
const appRootFiles = new Set(["lib.rs", "main.rs"]);
const appRootFolders = new Set(["bin", "shared"]);
const crateVisibleRouter = /\bpub\(crate\)\s+fn\s+router\s*\(/;

export const rule: Rule = {
  id: "api-feature-shape",
  message:
    "Files outside the API Feature shape are banned. Use apps/api/src/<feature>/ with exactly mod.rs (pub(crate) fn router), routes/{mod,list,get,create,update,delete}.rs, service.rs, repo.rs, model.rs and error.rs instead.",
  run: (project) => {
    const { rustApps } = loadCodeMap(project);
    const locations: string[] = [];
    const filesByFeature = new Map<string, Set<string>>();
    for (const file of project.files) {
      const [top, app = "", src, first, ...rest] = file.split("/");
      if (top !== "apps" || !rustApps.has(app) || src !== "src" || first === undefined) {
        continue;
      }
      if (rest.length === 0) {
        if (!appRootFiles.has(first)) {
          locations.push(file);
        }
        continue;
      }
      if (appRootFolders.has(first)) {
        continue;
      }
      const featureRoot = `apps/${app}/src/${first}`;
      const featureFile = rest.join("/");
      const files = filesByFeature.get(featureRoot) ?? new Set<string>();
      filesByFeature.set(featureRoot, files.add(featureFile));
      if (!allowedFiles.has(featureFile)) {
        locations.push(file);
      }
    }
    for (const [featureRoot, files] of filesByFeature) {
      for (const missing of requiredFiles.filter((file) => !files.has(file))) {
        locations.push(`${featureRoot}/${missing} is missing`);
      }
      if (files.has("mod.rs")) {
        const router = readFileSync(join(project.root, featureRoot, "mod.rs"), "utf8");
        if (!crateVisibleRouter.test(router)) {
          locations.push(`${featureRoot}/mod.rs has no pub(crate) fn router`);
        }
      }
    }
    return locations.map((location) => ({ location }));
  },
};
