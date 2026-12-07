import { eslintRule } from "../eslint-rule.ts";
import { tsEnumsConfig, tsEnumsMessage } from "../eslint/naming.ts";

export const rule = eslintRule("ts-enums", tsEnumsMessage, tsEnumsConfig);
