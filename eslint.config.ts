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
import { vendoredConfig } from "./checks/src/eslint/vendored.ts";

export default defineConfig([
  vendoredConfig,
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
