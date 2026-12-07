import tseslint from "typescript-eslint";
import { naming } from "./naming.js";

export { enumMessage } from "./naming.js";

export const config = [
  {
    ignores: ["**/node_modules/", "**/.next/", "**/target/", "checks/samples/"],
  },
  {
    files: ["**/*.{ts,tsx,mts,cts}"],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: { projectService: true },
    },
    plugins: { "@typescript-eslint": tseslint.plugin },
    linterOptions: {
      noInlineConfig: true,
      reportUnusedDisableDirectives: "error",
    },
  },
  ...naming,
];
