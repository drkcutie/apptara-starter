import { basename } from "node:path";
import { apiFeatureNames, migrationFiles } from "../migrations.ts";
import type { Rule } from "../rule.ts";

const migrationName = /^\d{14}_([a-z0-9]+(?:_[a-z0-9]+)*)\.sql$/;

function namesExistingFeature(nameAfterTimestamp: string, featureNames: Set<string>): boolean {
  return [...featureNames].some((featureName) => nameAfterTimestamp.startsWith(`${featureName}_`));
}

export const rule: Rule = {
  id: "migration-names",
  message:
    "Migration names other than <timestamp>_<feature>_<description>.sql for an existing Feature are banned. Use that form instead, for example 20261207000000_notes_create_table.sql for the notes Feature.",
  run: (project) =>
    migrationFiles(project)
      .filter((file) => {
        const nameAfterTimestamp = migrationName.exec(basename(file))?.[1];
        return (
          nameAfterTimestamp === undefined ||
          !namesExistingFeature(nameAfterTimestamp, apiFeatureNames(project, file))
        );
      })
      .map((location) => ({ location })),
};
