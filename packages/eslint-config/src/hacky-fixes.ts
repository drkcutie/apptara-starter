import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";
import {
  noDomAccess,
  noForcedRerender,
  noHydrationSuppression,
  noPageReload,
} from "./hacky-fix-rules.ts";

const hackyFixRules = {
  meta: { name: "hacky-fixes" },
  rules: {
    "no-dom-access": noDomAccess,
    "no-page-reload": noPageReload,
    "no-forced-rerender": noForcedRerender,
    "no-hydration-suppression": noHydrationSuppression,
  },
};

const hackyFixesPlugin: { meta: { name: string } } = hackyFixRules;

export const hackyFixes = defineConfig([
  {
    plugins: {
      "@typescript-eslint": tseslint.plugin,
      "hacky-fixes": hackyFixesPlugin,
    },
    rules: {
      "hacky-fixes/no-dom-access": "error",
      "hacky-fixes/no-page-reload": "error",
      "hacky-fixes/no-forced-rerender": "error",
      "hacky-fixes/no-hydration-suppression": "error",
      "@typescript-eslint/no-floating-promises": ["error", { ignoreVoid: false }],
    },
  },
]);
