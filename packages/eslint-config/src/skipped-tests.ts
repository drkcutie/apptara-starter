import vitest from "@vitest/eslint-plugin";
import { defineConfig } from "eslint/config";
import playwright from "eslint-plugin-playwright";

export const skippedTests = defineConfig([
  {
    files: ["**/*.{test,spec}.{ts,tsx,js,jsx,mts,cts}"],
    plugins: { vitest, playwright },
    rules: {
      "vitest/no-disabled-tests": "error",
      "vitest/warn-todo": "error",
      "playwright/no-skipped-test": ["error", { allowConditional: false, disallowFixme: true }],
    },
  },
]);
