import { readFileSync } from "node:fs";
import { join } from "node:path";
import { migrationFiles } from "../migrations.ts";
import type { Rule } from "../rule.ts";

const tableNameStatement =
  /\b(?:create\s+(?:unlogged\s+)?table(?:\s+if\s+not\s+exists)?|alter\s+table\s+(?:if\s+exists\s+)?(?:only\s+)?\S+\s+rename\s+to)\s+("[^"]*"|[^\s(;]+)/gi;
const snakeCase = /^[a-z][a-z0-9]*(_[a-z0-9]+)*$/;

function lineOf(text: string, index: number): number {
  return text.slice(0, index).split("\n").length;
}

export const rule: Rule = {
  id: "migration-table-names",
  message:
    "Quoted and non-snake_case table names are banned. Use unquoted snake_case instead, for example CREATE TABLE note_tags.",
  run: (project) =>
    migrationFiles(project).flatMap((file) => {
      const sql = readFileSync(join(project.root, file), "utf8");
      return [...sql.matchAll(tableNameStatement)]
        .filter((match) => {
          const tableName = (match[1] ?? "").split(".").at(-1) ?? "";
          return !snakeCase.test(tableName);
        })
        .map((match) => ({ location: `${file}:${String(lineOf(sql, match.index))}` }));
    }),
};
