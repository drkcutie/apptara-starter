import { scanWithAstGrep } from "../ast-grep.ts";
import { loadCodeMap } from "../boundaries.ts";
import type { Rule } from "../rule.ts";

const message =
  "Database library (sqlx) use outside a Feature's repo.rs is banned. Use a function in apps/api/src/<feature>/repo.rs instead and call it from the service.";

export const rule: Rule = {
  id: "database-confinement",
  message,
  claims: (finding) => finding.tool === "ast-grep" && finding.code === "database-confinement",
  run: (project) => {
    const { areaOf } = loadCodeMap(project);
    const confinedFiles = project.files.filter((file) => {
      const area = areaOf(file);
      const isFeatureOrShared = area.kind === "feature" || area.kind === "shared";
      return isFeatureOrShared && file.endsWith(".rs") && !file.endsWith("/repo.rs");
    });
    return scanWithAstGrep(project.root, "database-confinement", confinedFiles).map((finding) => {
      if (finding.message !== message) {
        throw new Error("checks/ast-grep/rules/database-confinement.yml message has drifted.");
      }
      return { location: `${finding.file}:${String(finding.line)}` };
    });
  },
};
