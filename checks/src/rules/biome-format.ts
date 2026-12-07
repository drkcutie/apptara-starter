import { biome } from "../formatters.ts";
import type { Rule } from "../rule.ts";

export const rule: Rule = {
  id: "biome-format",
  message:
    "Unformatted TypeScript and JavaScript are banned. Use `pnpm format` instead, which rewrites the file with Biome.",
  run: (project) =>
    biome
      .findUnformatted(project.root, project.files.filter(biome.formats))
      .map((location) => ({ location })),
};
