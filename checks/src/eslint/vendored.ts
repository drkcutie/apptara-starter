import { fileURLToPath } from "node:url";
import type { Linter } from "eslint";
import { readVendoredFolders } from "../project.ts";

const repositoryRoot = fileURLToPath(new URL("../../../", import.meta.url));

export const vendoredConfig: Linter.Config = {
  ignores: readVendoredFolders(repositoryRoot).map((folder) => `${folder.replace(/\/+$/, "")}/**`),
};
