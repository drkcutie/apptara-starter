import { readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { isTypeScriptSource, loadCodeMap } from "../boundaries.ts";
import type { Rule } from "../rule.ts";

const logicNodes = new Set([
  ts.SyntaxKind.IfStatement,
  ts.SyntaxKind.SwitchStatement,
  ts.SyntaxKind.ForStatement,
  ts.SyntaxKind.ForInStatement,
  ts.SyntaxKind.ForOfStatement,
  ts.SyntaxKind.WhileStatement,
  ts.SyntaxKind.DoStatement,
  ts.SyntaxKind.TryStatement,
  ts.SyntaxKind.ConditionalExpression,
  ts.SyntaxKind.BinaryExpression,
  ts.SyntaxKind.PrefixUnaryExpression,
  ts.SyntaxKind.PostfixUnaryExpression,
  ts.SyntaxKind.ArrowFunction,
  ts.SyntaxKind.FunctionExpression,
  ts.SyntaxKind.ClassDeclaration,
  ts.SyntaxKind.ClassExpression,
]);

function isLogic(node: ts.Node): boolean {
  if (logicNodes.has(node.kind)) {
    return true;
  }
  if (ts.isFunctionDeclaration(node)) {
    return true;
  }
  return ts.isCallExpression(node) && !ts.isIdentifier(node.expression);
}

function isExported(statement: ts.Statement): boolean {
  return (
    ts.canHaveModifiers(statement) &&
    (ts.getModifiers(statement) ?? []).some(
      (modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword,
    )
  );
}

function findLogic(source: ts.SourceFile): ts.Node[] {
  const found: ts.Node[] = [];
  const visit = (node: ts.Node): void => {
    if (isLogic(node)) {
      found.push(node);
      return;
    }
    ts.forEachChild(node, visit);
  };
  for (const statement of source.statements) {
    if (ts.isImportDeclaration(statement)) {
      continue;
    }
    if (ts.isFunctionDeclaration(statement) && isExported(statement)) {
      ts.forEachChild(statement, visit);
      continue;
    }
    const isExportedValue =
      (ts.isVariableStatement(statement) && isExported(statement)) ||
      ts.isExportAssignment(statement);
    if (isExportedValue) {
      ts.forEachChild(statement, visit);
      continue;
    }
    found.push(statement);
  }
  return found;
}

export const rule: Rule = {
  id: "route-logic",
  message:
    "Logic in Next.js route files is banned. Use a function exported from a Feature's index.ts instead, and keep the route to imports, awaited Feature calls and JSX.",
  run: (project) => {
    const { areaOf } = loadCodeMap(project);
    const locations: string[] = [];
    for (const file of project.files) {
      if (!isTypeScriptSource(file) || areaOf(file).kind !== "route") {
        continue;
      }
      const source = ts.createSourceFile(
        file,
        readFileSync(join(project.root, file), "utf8"),
        ts.ScriptTarget.Latest,
        true,
        file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
      );
      for (const node of findLogic(source)) {
        const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
        locations.push(`${file}:${String(line + 1)}`);
      }
    }
    return locations.map((location) => ({ location }));
  },
};
