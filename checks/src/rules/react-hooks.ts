import { eslintRule } from "../eslint-rule.ts";
import { reactHooksConfig, reactHooksMessage } from "../eslint/react-hooks.ts";

export const rule = eslintRule("react-hooks", reactHooksMessage, reactHooksConfig);
