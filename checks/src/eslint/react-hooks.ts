import type { Linter } from "eslint";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";
import { lintedFiles } from "../eslint-rule.ts";

export const reactHooksMessage =
  "Conditional hook calls and incomplete hook dependency lists are banned. Use hooks at the top level of a component or hook with every value they read listed in the dependency array instead, for example `useEffect(() => subscribe(channel), [channel])` in packages/react-effects.";

export const reactHooksConfig: Linter.Config[] = [
  {
    name: "react-hooks",
    files: [lintedFiles],
    languageOptions: { parser: tseslint.parser },
    plugins: { "react-hooks": { rules: reactHooks.rules } },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error",
    },
  },
];
