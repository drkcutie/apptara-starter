import { spawnSync } from "node:child_process";
import { listWebFeatures, readFeatureMap } from "../feature-maps.ts";
import type { Project } from "../project.ts";
import type { Rule } from "../rule.ts";

function lastCommitTouching(project: Project, path: string): string | undefined {
  const log = spawnSync("git", ["log", "-1", "--format=%H", "--", path], {
    cwd: project.root,
    encoding: "utf8",
  });
  const commit = log.stdout.trim();
  return log.status === 0 && commit !== "" ? commit : undefined;
}

function isAtOrAfter(project: Project, later: string, earlier: string): boolean {
  return (
    spawnSync("git", ["merge-base", "--is-ancestor", earlier, later], { cwd: project.root })
      .status === 0
  );
}

export const rule: Rule = {
  id: "feature-map-sync",
  message:
    'Feature components changed after the Feature map was last synced are banned. Use the same change to update .claude/skills/verify/features/<feature>.md and its "sync: <commit>" line instead.',
  run: (project) =>
    listWebFeatures(project)
      .filter(({ mapPath }) => project.files.includes(mapPath))
      .flatMap((feature) => {
        const componentsChange = lastCommitTouching(project, `${feature.root}/components`);
        const mapChange = lastCommitTouching(project, feature.mapPath);
        if (componentsChange === undefined || mapChange === undefined) {
          return [];
        }
        const { syncCommit } = readFeatureMap(project, feature.mapPath);
        const isSynced =
          isAtOrAfter(project, mapChange, componentsChange) ||
          (syncCommit !== undefined && isAtOrAfter(project, syncCommit, componentsChange));
        return isSynced
          ? []
          : [
              {
                location: `${feature.root}/components changed in ${componentsChange.slice(0, 7)} after ${feature.mapPath} (sync: ${syncCommit ?? "none"})`,
              },
            ];
      }),
};
