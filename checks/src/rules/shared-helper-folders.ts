import { loadCodeMap } from "../boundaries.ts";
import type { Rule } from "../rule.ts";

const looseSharedFile = /^apps\/([^/]+)\/src\/shared\/([^/]+)$/;

export const rule: Rule = {
  id: "shared-helper-folders",
  message:
    "Files directly inside a shared/ folder are banned. Use a purpose-named folder instead, for example apps/web/src/shared/format-date/format-date.ts.",
  run: (project) => {
    const { rustApps } = loadCodeMap(project);
    return project.files
      .filter((file) => {
        const [, app = "", fileName] = looseSharedFile.exec(file) ?? [];
        const isRustModuleFile = rustApps.has(app) && fileName === "mod.rs";
        return fileName !== undefined && !isRustModuleFile;
      })
      .map((location) => ({ location }));
  },
};
