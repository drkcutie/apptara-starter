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

export default defineConfig([
  { ignores: ["checks/samples/**", "**/.next/**", ".claude/worktrees/**"] },
  reactEffectsConfig,
  reactHooksConfig,
  tsEnumsConfig,
  tsDefaultExportsConfig,
  tsVagueNamesConfig,
  tsIdentifierCaseConfig,
  tsBooleanPrefixConfig,
]);
