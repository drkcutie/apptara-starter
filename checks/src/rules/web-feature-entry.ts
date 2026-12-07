import { readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { loadCodeMap } from "../boundaries.ts";
import type { Rule } from "../rule.ts";

function isNamedReExport(statement: ts.Statement): boolean {
  if (!ts.isExportDeclaration(statement) || statement.moduleSpecifier === undefined) {
    return false;
  }
  const clause = statement.exportClause;
  if (clause === undefined || !ts.isNamedExports(clause)) {
    return false;
  }
  return clause.elements.every((element) => element.name.text !== "default");
}

export const rule: Rule = {
  id: "web-feature-entry",
  message:
    'Logic, wildcard exports and default exports in a Feature\'s index.ts are banned. Use named re-exports instead, such as export { NoteList } from "./components/note-list".',
  run: (project) => {
    const { areaOf } = loadCodeMap(project);
    const locations: string[] = [];
    for (const file of project.files) {
      const area = areaOf(file);
      if (area.kind !== "feature" || file !== `${area.root}/index.ts`) {
        continue;
      }
      const source = ts.createSourceFile(
        file,
        readFileSync(join(project.root, file), "utf8"),
        ts.ScriptTarget.Latest,
      );
      for (const statement of source.statements.filter((entry) => !isNamedReExport(entry))) {
        const { line } = source.getLineAndCharacterOfPosition(statement.getStart(source));
        locations.push(`${file}:${String(line + 1)}`);
      }
    }
    return locations.map((location) => ({ location }));
  },
};
