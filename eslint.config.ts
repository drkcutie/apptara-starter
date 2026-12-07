import { readFileSync } from "node:fs";
import { base, debugOutput, escapeHatches, hackyFixes, skippedTests } from "@repo/eslint-config";
import { defineConfig } from "eslint/config";
import {
  tsBooleanPrefixConfig,
  tsDefaultExportsConfig,
  tsEnumsConfig,
  tsIdentifierCaseConfig,
  tsVagueNamesConfig,
} from "./checks/src/eslint/naming.ts";
import { reactEffectsConfig } from "./checks/src/eslint/react-effects.ts";
import { reactHooksConfig } from "./checks/src/eslint/react-hooks.ts";

const vendoredFolders: unknown = JSON.parse(
  readFileSync(new URL("./checks/vendored.json", import.meta.url), "utf8"),
);
const vendoredIgnores = Array.isArray(vendoredFolders)
  ? vendoredFolders.map((folder) => `${String(folder)}/**`)
  : [];

export default defineConfig([
  { ignores: vendoredIgnores },
  { ignores: ["checks/samples/**", "**/.next/**", ".claude/worktrees/**"] },
  base,
  escapeHatches,
  hackyFixes,
  debugOutput,
  skippedTests,
  reactEffectsConfig,
  reactHooksConfig,
  tsEnumsConfig,
  tsDefaultExportsConfig,
  tsVagueNamesConfig,
  tsIdentifierCaseConfig,
  tsBooleanPrefixConfig,
]);
