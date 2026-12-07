import { loadCodeMap } from "../boundaries.ts";
import type { Rule } from "../rule.ts";

const indexFile = /(^|\/)index\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/;

export const rule: Rule = {
  id: "barrel-files",
  message:
    "Barrel files are banned. Use an import of the file that defines the code instead; only features/<feature>/index.ts may re-export.",
  run: (project) => {
    const { areaOf } = loadCodeMap(project);
    return project.files
      .filter((file) => {
        if (!file.startsWith("apps/") || !indexFile.test(file)) {
          return false;
        }
        const area = areaOf(file);
        return area.kind !== "feature" || file !== `${area.root}/index.ts`;
      })
      .map((location) => ({ location }));
  },
};
