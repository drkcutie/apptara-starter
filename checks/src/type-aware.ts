import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import type { Linter } from "eslint";
import type { Project } from "./project.ts";

const typeScriptFile = /\.(ts|tsx|mts|cts)$/;
const defaultProjectFileLimitOption =
  "maximumDefaultProjectFileMatchCount_THIS_WILL_SLOW_DOWN_LINTING";

function hasTsconfigAbove(root: string, file: string): boolean {
  let folder = dirname(file);
  while (folder !== ".") {
    if (existsSync(join(root, folder, "tsconfig.json"))) {
      return true;
    }
    folder = dirname(folder);
  }
  return existsSync(join(root, "tsconfig.json"));
}

export function filesWithoutTsconfig(project: Project): string[] {
  return project.files.filter(
    (file) => typeScriptFile.test(file) && !hasTsconfigAbove(project.root, file),
  );
}

export function typeAwareParserOptions(project: Project): Linter.ParserOptions {
  const defaultProjectFiles = filesWithoutTsconfig(project).map((file) =>
    file.replace(/[[\]()*?{}!+@]/g, "\\$&"),
  );
  return {
    projectService: {
      allowDefaultProject: defaultProjectFiles,
      [defaultProjectFileLimitOption]: Math.max(8, defaultProjectFiles.length),
    },
    tsconfigRootDir: project.root,
  };
}
