import { fileURLToPath } from "node:url";
import { findLintFindings } from "../lint/findings.ts";
import { loadRuleFiles } from "../rule.ts";
import type { LintFinding, Rule } from "../rule.ts";

const id = "lint-findings";
const rulesFolder = fileURLToPath(new URL("./", import.meta.url));

async function loadClaims(): Promise<((finding: LintFinding) => boolean)[]> {
  const ruleFiles = await loadRuleFiles(rulesFolder);
  return ruleFiles.flatMap(({ rule: checkRule }) =>
    checkRule?.claims === undefined || checkRule.id === id ? [] : [checkRule.claims],
  );
}

export const rule: Rule = {
  id,
  message:
    "Lint findings without their own check rule are banned. Use the fix the tool describes after the location instead, and add a check rule that names the replacement if the finding is common.",
  run: async (project) => {
    const claims = await loadClaims();
    return (await findLintFindings(project))
      .filter((finding) => !claims.some((isClaimed) => isClaimed(finding)))
      .map((finding) => ({
        location: `${finding.location} (${finding.tool} ${finding.code ?? "error"}: ${finding.text})`,
      }));
  },
};
