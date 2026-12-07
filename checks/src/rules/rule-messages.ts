import { join, relative } from "node:path";
import { loadRuleFiles } from "../rule.ts";
import type { Rule } from "../rule.ts";

const projectRulesFolder = "checks/src/rules";
const namesReplacement = /^.+ (is|are) banned\. Use .+ instead\b/s;

export const rule: Rule = {
  id: "rule-messages",
  message:
    'Rule messages that do not name a replacement are banned. Use the form "<X> is banned. Use <Y> instead." instead, for example "Enums are banned. Use a union of string literals instead."',
  run: async (project) => {
    const ruleFiles = await loadRuleFiles(join(project.root, projectRulesFolder));
    return ruleFiles
      .filter(({ rule: projectRule }) => !namesReplacement.test(projectRule?.message ?? ""))
      .map(({ path }) => ({ location: relative(project.root, path) }));
  },
};
