import { eslintRule } from "../eslint-rule.ts";
import { tsVagueNamesConfig, tsVagueNamesMessage } from "../eslint/naming.ts";

export const rule = eslintRule("ts-vague-names", tsVagueNamesMessage, tsVagueNamesConfig);
