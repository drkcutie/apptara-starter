import { eslintRule } from "../eslint-rule.ts";
import { reactEffectsConfig, reactEffectsMessage } from "../eslint/react-effects.ts";

export const rule = eslintRule("react-effects", reactEffectsMessage, reactEffectsConfig);
