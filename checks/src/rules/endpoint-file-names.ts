import { readFileSync } from "node:fs";
import { basename, join } from "node:path";
import type { Rule } from "../rule.ts";

const endpointFileNames = new Set(["list.rs", "get.rs", "create.rs", "update.rs", "delete.rs"]);
const endpointAttribute = /#\[\s*(utoipa::)?path\s*\(/;

export const rule: Rule = {
  id: "endpoint-file-names",
  message:
    "Endpoint files not named list, get, create, update or delete are banned. Use one file per verb instead, for example notes/create.rs for POST /notes.",
  run: (project) =>
    project.files
      .filter((file) => file.endsWith(".rs") && !endpointFileNames.has(basename(file)))
      .filter((file) => endpointAttribute.test(readFileSync(join(project.root, file), "utf8")))
      .map((location) => ({ location })),
};
