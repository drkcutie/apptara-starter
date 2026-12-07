import { fileURLToPath } from "node:url";
import { loadProject } from "./project.ts";
import { loadRuleFiles } from "./rule.ts";

const rulesFolder = fileURLToPath(new URL("./rules/", import.meta.url));

const project = loadProject(process.cwd());
const ruleFiles = await loadRuleFiles(rulesFolder);
const report: string[] = [];

for (const { path, rule } of ruleFiles) {
  if (rule === undefined) {
    throw new Error(`${path} must export a rule with id, message and run.`);
  }
  const violations = await rule.run(project);
  for (const violation of violations) {
    report.push(`${rule.id}: ${violation.location}: ${rule.message}`);
  }
}

if (report.length > 0) {
  process.stdout.write(`${report.join("\n")}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write(`pnpm check passed ${String(ruleFiles.length)} rules.\n`);
}
