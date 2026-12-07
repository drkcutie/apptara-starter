import { defineConfig } from "eslint/config";
import { reactEffectsConfig } from "./checks/src/eslint/react-effects.ts";
import { reactHooksConfig } from "./checks/src/eslint/react-hooks.ts";

export default defineConfig([
  { ignores: ["checks/samples/**", "**/.next/**", ".claude/worktrees/**"] },
  reactEffectsConfig,
  reactHooksConfig,
]);
