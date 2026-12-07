import type { Rule } from "../rule.ts";

const junkName = /^(utils?|helpers?|common|libs?|misc|shared)$|[-_](utils?|helpers?|common|misc)$/i;
const sharedHelperRoot = /^apps\/[^/]+\/src\/shared$/;
const rustCrateRoot = "lib.rs";

function stemOf(fileName: string): string {
  return fileName.split(".")[0] ?? fileName;
}

function junkSegment(file: string): string | undefined {
  const segments = file.split("/");
  const fileName = segments.pop() ?? "";
  for (const [index, folder] of segments.entries()) {
    const path = segments.slice(0, index + 1).join("/");
    if (junkName.test(folder) && !sharedHelperRoot.test(path)) {
      return `${path}/`;
    }
  }
  if (fileName !== rustCrateRoot && junkName.test(stemOf(fileName))) {
    return file;
  }
  return undefined;
}

export const rule: Rule = {
  id: "junk-drawer-names",
  message:
    "Junk-drawer names (utils, helpers, common, lib, misc, shared outside apps/<app>/src/shared) are banned. Use a name that says what the code does instead, for example format-date or retry.",
  run: (project) => {
    const locations = new Set<string>();
    for (const file of project.files) {
      const segment = junkSegment(file);
      if (segment !== undefined) {
        locations.add(segment);
      }
    }
    return [...locations].map((location) => ({ location }));
  },
};
