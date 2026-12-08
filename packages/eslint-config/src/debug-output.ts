import { defineConfig } from "eslint/config";

const commandLineTools = [
  "checks/**",
  "packages/verify/**",
  "packages/daily-task/**",
  ".claude/**",
];

export const debugOutput = defineConfig([
  {
    ignores: commandLineTools,
    rules: {
      "no-console": "error",
    },
  },
]);
