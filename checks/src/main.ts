import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { loadProject } from "./project.ts";
import { loadRuleFiles } from "./rule.ts";

const rulesFolder = fileURLToPath(new URL("./rules/", import.meta.url));

const { values: options } = parseArgs({
  options: { only: { type: "string", multiple: true } },
});
const onlyRuleIds = new Set((options.only ?? []).flatMap((ids) => ids.split(",")));

const project = loadProject(process.cwd());
const ruleFiles = await loadRuleFiles(rulesFolder);
const isGitHubActions = process.env.GITHUB_ACTIONS === "true";
const errors: string[] = [];
const notices: string[] = [];
let ruleCount = 0;

for (const { path, rule } of ruleFiles) {
  if (rule === undefined) {
    throw new Error(`${path} must export a rule with id, message and run.`);
  }
  if (onlyRuleIds.size > 0 && !onlyRuleIds.has(rule.id)) {
    continue;
  }
  ruleCount += 1;
  const violations = await rule.run(project);
  for (const violation of violations) {
    if (rule.severity === "notice") {
      notices.push(`notice ${rule.id}: ${violation.location}: ${rule.message}`);
      if (isGitHubActions) {
        notices.push(`::notice file=${violation.location}::${rule.message}`);
      }
    } else {
      errors.push(`${rule.id}: ${violation.location}: ${rule.message}`);
    }
  }
}

if (notices.length > 0) {
  process.stdout.write(`${notices.join("\n")}\n`);
}
if (errors.length > 0) {
  process.stdout.write(`${errors.join("\n")}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write(`pnpm check passed ${String(ruleCount)} rules.\n`);
}
