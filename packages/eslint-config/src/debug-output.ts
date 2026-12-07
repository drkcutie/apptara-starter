import { defineConfig } from "eslint/config";

export const debugOutput = defineConfig([
  {
    rules: {
      "no-console": "error",
    },
  },
  {
    files: ["packages/logger/**"],
    rules: {
      "no-console": "off",
    },
  },
]);
