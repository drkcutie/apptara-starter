import { base, debugOutput, escapeHatches, hackyFixes, skippedTests } from "@repo/eslint-config";
import { defineConfig } from "eslint/config";
import { reactEffectsConfig } from "./checks/src/eslint/react-effects.ts";
import { reactHooksConfig } from "./checks/src/eslint/react-hooks.ts";

export default defineConfig([
  { ignores: ["checks/samples/**", "**/.next/**", ".claude/worktrees/**"] },
  base,
  escapeHatches,
  hackyFixes,
  debugOutput,
  skippedTests,
  reactEffectsConfig,
  reactHooksConfig,
]);
